package com.posmivo.posprinter

import android.content.Context
import android.webkit.WebResourceResponse
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.security.MessageDigest

class OfflineShell(context: Context, private val origin: String) {
  private val directory = File(context.noBackupFilesDir, "posmivo-shell-${hash(origin.toByteArray()).take(16)}").apply { mkdirs() }
  @Volatile private var manifest: JSONObject? = readManifest()
  private fun readManifest() = runCatching { JSONObject(File(directory,"current.json").readText()) }.getOrNull()
  private fun fetch(path: String): ByteArray {
    val connection = URL(origin + path).openConnection() as HttpURLConnection
    connection.connectTimeout=5000; connection.readTimeout=10000; connection.instanceFollowRedirects=false
    try {
      connection.setRequestProperty("Accept-Encoding","identity")
      check(connection.responseCode == 200) { "Data aplikasi belum dapat disimpan (${connection.responseCode})." }
      connection.inputStream.use { input ->
        val output=java.io.ByteArrayOutputStream(); val buffer=ByteArray(16384)
        while(true) { val count=input.read(buffer); if(count<0) break; output.write(buffer,0,count); check(output.size()<=16*1024*1024) { "Aset aplikasi terlalu besar." } }
        return output.toByteArray()
      }
    } finally { connection.disconnect() }
  }
  @Synchronized fun prepare(extraPaths: List<String>): Map<String,Any> {
    val previousGeneration=manifest?.optString("generation")
    require(URI(origin).scheme=="https" || URI(origin).host in listOf("10.0.2.2","localhost","127.0.0.1"))
    val remote=JSONObject(fetch("/api/offline-shell").toString(Charsets.UTF_8))
    val generation=remote.getString("generation")
    require(generation.matches(Regex("[a-f0-9]{64}")))
    val folder=File(directory,generation).apply { mkdirs() }
    val entries=JSONObject(); val paths=remote.getJSONArray("assets")
    var total=0L
    for(index in 0 until paths.length()) {
      val asset=paths.getJSONObject(index); val path=asset.getString("path")
      require(path.startsWith("/_next/static/") && !path.contains(".."))
      val expected=asset.getString("sha256"); val file=File(folder,expected)
      if(!file.exists() || hash(file.readBytes())!=expected) {
        val bytes=fetch(path); check(hash(bytes)==expected) { "Versi aset aplikasi berubah. Coba simpan data offline lagi." }; file.writeBytes(bytes)
      }
      total+=file.length(); check(total<=100L*1024*1024) { "Aset aplikasi melebihi batas penyimpanan." }
      entries.put(path,JSONObject().put("file","$generation/$expected").put("type",asset.getString("type")))
    }
    for(path in (listOf("/","/offline")+extraPaths.filter { it.startsWith("/images/") && !it.contains("..") }).distinct()) {
      val bytes=try { fetch(path) } catch(error:Exception) { if(path=="/" || path=="/offline" || path=="/images/posmivo-logo.png") throw error else continue }
      if(path=="/" || path=="/offline") {
        val html=bytes.toString(Charsets.UTF_8)
        check(html.contains("<!DOCTYPE html>",true)) { "Halaman offline tidak valid." }
        val refs=Regex("/_next/static/[^\"'<> ]+").findAll(html).map { it.value.substringBefore("\\") }.toList()
        check(refs.isNotEmpty() && refs.all { entries.has(it) }) { "Halaman dan aset belum memakai versi yang sama. Coba lagi." }
      }
      val name=hash(bytes);File(folder,name).writeBytes(bytes)
      entries.put(path,JSONObject().put("file","$generation/$name").put("type",if(path=="/"||path=="/offline") "text/html" else imageType(path)))
      total+=bytes.size;check(total<=100L*1024*1024)
    }
    // The open WebView may still import a lazy chunk from the previous build.
    // Keep those hashed public assets addressable after switching the HTML cache.
    // Deleting old generations is safe only after no view uses that generation.
    val oldEntries=manifest?.optJSONObject("entries")
    oldEntries?.keys()?.forEach { path ->
      if((path.startsWith("/_next/static/") || path.startsWith("/images/")) && !entries.has(path)) {
        val entry=oldEntries.getJSONObject(path)
        if(File(directory,entry.getString("file")).isFile) entries.put(path,entry)
      }
    }
    val next=JSONObject().put("generation",generation).put("entries",entries)
    val temporary=File(directory,"current.tmp");temporary.writeText(next.toString());check(temporary.renameTo(File(directory,"current.json")))
    manifest=next
    // Keep the previous generation until a later maintenance pass: another
    // WebView may still be finishing a resource request from that generation.
    return mapOf("generation" to generation,"bytes" to total,"ready" to true,"changed" to (previousGeneration!=generation))
  }
  fun response(url: String): WebResourceResponse? {
    val uri=runCatching { URI(url) }.getOrNull()?:return null
    val base=URI(origin)
    if(uri.scheme!=base.scheme || uri.rawAuthority!=base.rawAuthority) return null
    val path=uri.path.ifEmpty { "/" }
    val entry=manifest?.optJSONObject("entries")?.optJSONObject(path)?:return null
    val file=File(directory,entry.getString("file"));if(!file.isFile) return null
    return WebResourceResponse(entry.getString("type"),"UTF-8",200,"OK",mapOf("Cache-Control" to "no-store","X-Posmivo-Offline-Shell" to "1"),file.inputStream())
  }
  fun ready()=manifest?.optJSONObject("entries")?.has("/")==true
  companion object {
    private fun hash(bytes:ByteArray)=MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }
    private fun imageType(path:String)=when(path.substringAfterLast('.').lowercase()) { "svg"->"image/svg+xml";"png"->"image/png";"webp"->"image/webp";else->"image/jpeg" }
  }
}
