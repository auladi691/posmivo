package com.posmivo.posprinter

import com.reactnativecommunity.webview.OfflineWebViewClient
import android.Manifest
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.io.BufferedOutputStream
import java.net.InetSocketAddress
import java.net.Socket
import java.util.UUID

private val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

class PosPrinterModule : Module() {
  private val documents by lazy { OfflineDocuments(context) }
  private var shell: OfflineShell? = null
  private var shellOrigin = ""
  private fun offlineShell(origin:String):OfflineShell {
    if(shell == null || shellOrigin != origin) { shell=OfflineShell(context,origin); shellOrigin=origin }
    return shell!!
  }
  private fun webViews(view:android.view.View):List<android.webkit.WebView> {
    if(view is android.webkit.WebView) return listOf(view)
    return if(view is android.view.ViewGroup) (0 until view.childCount).flatMap { webViews(view.getChildAt(it)) } else emptyList()
  }
  override fun definition() = ModuleDefinition {
    Name("ExpoPosPrinter")
    Function("hardwareKey") { Settings.Secure.getString(context.contentResolver, Settings.Secure.ANDROID_ID) ?: "" }
    AsyncFunction("readOfflineDocument") Coroutine { key:String ->
      withContext(Dispatchers.IO) { documents.read(key) }
    }
    AsyncFunction("writeOfflineDocument") Coroutine { key:String, revision:Double, value:String ->
      withContext(Dispatchers.IO) { documents.write(key,revision.toLong(),value).toDouble() }
    }
    AsyncFunction("prepareOfflineShell") Coroutine { origin:String, images:List<String> ->
      withContext(Dispatchers.IO) { offlineShell(origin).prepare(images) }
    }
    AsyncFunction("installOfflineShell") Coroutine { origin:String ->
      withContext(Dispatchers.Main) {
        val activity=appContext.currentActivity ?: throw Exceptions.ReactContextLost()
        val cache=offlineShell(origin)
        val view=webViews(activity.window.decorView).firstOrNull()
        if(view == null) false else {
          val original=view.webViewClient
          when(original) {
            is OfflineWebViewClient -> true
            is com.reactnativecommunity.webview.RNCWebViewClient -> {view.webViewClient=OfflineWebViewClient(original,cache);true}
            else -> false
          }
        }
      }
    }

    AsyncFunction("getBondedDevices").Coroutine<List<Map<String, String>>> {
      withContext(Dispatchers.IO) { bondedDevices() }
    }
    AsyncFunction("discoverLanPrinters").Coroutine<List<Map<String, Any>>> {
      LanPrinterDiscovery(context).discover()
    }

    AsyncFunction("printLan") Coroutine { host: String, port: Int, bytes: List<Int> ->
      withContext(Dispatchers.IO) {
        require(host.isNotBlank()) { "Alamat IP printer belum diisi." }
        require(port in 1..65535) { "Port printer tidak valid." }
        val socket = Socket()
        var writing = false
        try {
          coroutineScope {
            val watchdog = launch { delay(20000); runCatching { socket.close() } }
            try {
              socket.connect(InetSocketAddress(host, port), 5000)
              socket.soTimeout = 5000
              socket.tcpNoDelay = true
              val output = socket.getOutputStream()
              writing = true
              output.write(bytes.toByteArray())
              output.flush()
              delay(200)
            } finally { watchdog.cancel() }
          }
        } catch (error: Exception) {
          throw deliveryError(writing, error)
        } finally {
          runCatching { socket.close() }
        }
        true
      }
    }

    AsyncFunction("printBluetooth") Coroutine { address: String, bytes: List<Int> ->
      withContext(Dispatchers.IO) {
        ensureBluetoothPermission()
        val adapter = BluetoothAdapter.getDefaultAdapter()
          ?: notSent("Bluetooth tidak tersedia pada tablet ini.")
        if (!adapter.isEnabled) notSent("Aktifkan Bluetooth pada tablet.")
        val device = adapter.bondedDevices.firstOrNull { it.address == address }
          ?: notSent("Printer Bluetooth belum dipasangkan di Pengaturan Android.")
        val socket = device.createRfcommSocketToServiceRecord(SPP_UUID)
        var writing = false
        try {
          coroutineScope {
            val watchdog = launch { delay(20000); runCatching { socket.close() } }
            try {
              socket.connect()
              val output = socket.outputStream
              val data = bytes.toByteArray()
              var offset = 0
              while (offset < data.size) {
                val size = minOf(256, data.size - offset)
                writing = true
                output.write(data, offset, size)
                output.flush()
                offset += size
                if (offset < data.size) delay(30)
              }
              delay(350)
            } finally { watchdog.cancel() }
          }
        } catch (error: Exception) {
          throw deliveryError(writing, error)
        } finally {
          runCatching { socket.close() }
        }
        true
      }
    }
  }

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun deliveryError(writing: Boolean, error: Exception) = CodedException(
    if (writing) "ERR_PRINT_DELIVERY_UNKNOWN" else "ERR_PRINT_NOT_SENT",
    if (writing) "Pengiriman terputus. Periksa hasil kertas sebelum mencetak ulang." else "Printer belum menerima data. Periksa koneksi printer.",
    error
  )

  private fun notSent(message: String): Nothing = throw CodedException("ERR_PRINT_NOT_SENT", message, null)

  private fun ensureBluetoothPermission() {
    if (
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
      context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
    ) notSent("Izin perangkat sekitar diperlukan untuk memakai printer Bluetooth.")
  }

  private fun bondedDevices(): List<Map<String, String>> {
    ensureBluetoothPermission()
    val adapter = BluetoothAdapter.getDefaultAdapter() ?: return emptyList()
    if (!adapter.isEnabled) return emptyList()
    return adapter.bondedDevices
      .sortedBy { it.name ?: it.address }
      .map { device ->
        mapOf(
          "name" to (device.name ?: "Printer Bluetooth"),
          "address" to device.address,
          "type" to when (device.type) {
            BluetoothDevice.DEVICE_TYPE_CLASSIC -> "classic"
            BluetoothDevice.DEVICE_TYPE_DUAL -> "dual"
            BluetoothDevice.DEVICE_TYPE_LE -> "low_energy"
            else -> "unknown"
          }
        )
      }
  }

  private fun List<Int>.toByteArray(): ByteArray =
    ByteArray(size) { index -> this[index].coerceIn(0, 255).toByte() }
}
