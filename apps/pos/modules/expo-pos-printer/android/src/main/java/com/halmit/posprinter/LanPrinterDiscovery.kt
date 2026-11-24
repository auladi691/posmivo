package com.posmivo.posprinter

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.net.wifi.WifiManager
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import java.net.Inet4Address
import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList

/** Only searches the tablet's connected LAN; no print data is sent during discovery. */
@Suppress("DEPRECATION")
class LanPrinterDiscovery(private val context: Context) {
  suspend fun discover(): List<Map<String, Any>> = withContext(Dispatchers.IO) {
    val connectivity = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    val network = connectivity.allNetworks.firstOrNull { candidate ->
      connectivity.getNetworkCapabilities(candidate)?.let {
        it.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || it.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
      } == true
    } ?: error("Hubungkan tablet ke Wi-Fi atau LAN yang sama dengan printer.")
    val link = connectivity.getLinkProperties(network)?.linkAddresses?.firstOrNull {
      it.address is Inet4Address && (it.address.isSiteLocalAddress || it.address.isLinkLocalAddress)
    } ?: error("Alamat jaringan lokal belum tersedia. Gunakan input IP manual.")
    val own = link.address.address
    fun number(bytes: ByteArray): Long = bytes.fold(0L) { value, byte -> (value shl 8) or (byte.toLong() and 255) }
    val ownNumber = number(own)
    val mask = (0xffffffffL shl (32 - link.prefixLength)) and 0xffffffffL
    val prefix = ownNumber and mask
    fun local(host: String): Boolean = runCatching {
      val ip = java.net.InetAddress.getByName(host)
      ip is Inet4Address && (ip.isSiteLocalAddress || ip.isLinkLocalAddress) && (number(ip.address) and mask) == prefix && number(ip.address) != ownNumber
    }.getOrDefault(false)
    val results = ConcurrentHashMap<String, Map<String, Any>>()
    val semaphore = Semaphore(16)
    val listeners = CopyOnWriteArrayList<NsdManager.DiscoveryListener>()
    val nsd = context.getSystemService(Context.NSD_SERVICE) as NsdManager
    val wifi = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
    val lock = wifi.createMulticastLock("posmivo-printer-discovery").apply { setReferenceCounted(false) }
    runCatching { lock.acquire() }
    try {
      coroutineScope {
        suspend fun probe(host: String, port: Int, name: String, source: String) {
          if (!local(host) || port !in 1..65535) return
          semaphore.withPermit {
            runCatching {
              Socket().use { socket ->
                network.bindSocket(socket)
                socket.connect(InetSocketAddress(host, port), 250)
              }
              val key = "$host:$port"
              val candidate = mapOf("name" to name.take(100), "host" to host, "port" to port, "source" to source)
              if (source == "mdns") results[key] = candidate else results.putIfAbsent(key, candidate)
            }
          }
        }
        val scope = this
        val accepting = java.util.concurrent.atomic.AtomicBoolean(true)
        for (service in listOf("_pdl-datastream._tcp.", "_printer._tcp.")) {
          val listener = object : NsdManager.DiscoveryListener {
            override fun onDiscoveryStarted(type: String) {}
            override fun onDiscoveryStopped(type: String) {}
            override fun onStartDiscoveryFailed(type: String, code: Int) {}
            override fun onStopDiscoveryFailed(type: String, code: Int) {}
            override fun onServiceLost(info: NsdServiceInfo) {}
            override fun onServiceFound(info: NsdServiceInfo) {
              if (!accepting.get()) return
              runCatching { nsd.resolveService(info, object : NsdManager.ResolveListener {
                override fun onResolveFailed(service: NsdServiceInfo, code: Int) {}
                override fun onServiceResolved(service: NsdServiceInfo) {
                  if (!accepting.get()) return
                  val host = service.host?.hostAddress ?: return
                  val port = if (info.serviceType.contains("_pdl-datastream")) service.port else 9100
                  scope.launch { probe(host, port, service.serviceName, "mdns") }
                }
              }) }
            }
          }
          listeners.add(listener)
          runCatching { nsd.discoverServices(service, NsdManager.PROTOCOL_DNS_SD, listener) }
        }
        // Bound generic discovery to at most the local /24 segment, even on a larger LAN.
        val segmentMask = mask or 0xffffff00L
        val start = ownNumber and segmentMask
        val last = start or (segmentMask xor 0xffffffffL)
        val probes = ((start + 1) until last).map { value ->
          launch {
            val host = (3 downTo 0).joinToString(".") { shift -> ((value shr (shift * 8)) and 255).toString() }
            probe(host, 9100, "Perangkat jaringan $host", "scan")
          }
        }
        probes.joinAll()
        delay(1200)
        accepting.set(false)
      }
    } finally {
      for (listener in listeners) runCatching { nsd.stopServiceDiscovery(listener) }
      if (lock.isHeld) lock.release()
    }
    results.values.sortedBy { it["host"].toString() }
  }
}
