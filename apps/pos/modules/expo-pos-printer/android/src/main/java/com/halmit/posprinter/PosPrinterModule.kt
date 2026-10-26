package com.halmit.posprinter

import android.Manifest
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.BufferedOutputStream
import java.net.InetSocketAddress
import java.net.Socket
import java.util.UUID

private val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

class PosPrinterModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ExpoPosPrinter")

    AsyncFunction("getBondedDevices").Coroutine<List<Map<String, String>>> {
      withContext(Dispatchers.IO) { bondedDevices() }
    }

    AsyncFunction("printLan") Coroutine { host: String, port: Int, bytes: List<Int> ->
      withContext(Dispatchers.IO) {
        require(host.isNotBlank()) { "Alamat IP printer belum diisi." }
        require(port in 1..65535) { "Port printer tidak valid." }
        val socket = Socket()
        try {
          socket.connect(InetSocketAddress(host, port), 5000)
          socket.soTimeout = 5000
          socket.tcpNoDelay = true
          BufferedOutputStream(socket.getOutputStream()).use { output ->
            output.write(bytes.toByteArray())
            output.flush()
          }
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
          ?: error("Bluetooth tidak tersedia pada tablet ini.")
        require(adapter.isEnabled) { "Aktifkan Bluetooth pada tablet." }
        val device = adapter.bondedDevices.firstOrNull { it.address == address }
          ?: error("Printer Bluetooth belum dipasangkan di Pengaturan Android.")
        val socket = device.createRfcommSocketToServiceRecord(SPP_UUID)
        try {
          socket.connect()
          BufferedOutputStream(socket.outputStream).use { output ->
            output.write(bytes.toByteArray())
            output.flush()
          }
        } finally {
          runCatching { socket.close() }
        }
        true
      }
    }
  }

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun ensureBluetoothPermission() {
    if (
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
      context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
    ) error("Izin perangkat sekitar diperlukan untuk memakai printer Bluetooth.")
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
