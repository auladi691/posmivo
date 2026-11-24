package com.posmivo.posprinter

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.charset.StandardCharsets

/** No Android/cloud backup: this database is tied to one physical terminal. */
class OfflineDocuments(context: Context) {
  private val db = SQLiteDatabase.openOrCreateDatabase(File(context.noBackupFilesDir, "posmivo-offline-v1.db"), null).apply {
    enableWriteAheadLogging()
    execSQL("PRAGMA synchronous=FULL")
    execSQL("CREATE TABLE IF NOT EXISTS documents (key TEXT PRIMARY KEY, revision INTEGER NOT NULL)")
    execSQL("CREATE TABLE IF NOT EXISTS chunks (key TEXT NOT NULL, position INTEGER NOT NULL, value BLOB NOT NULL, PRIMARY KEY(key, position))")
  }
  private fun validate(key: String) {
    require(key.matches(Regex("[A-Za-z0-9:_-]{1,180}"))) { "Kunci penyimpanan offline tidak valid." }
  }
  @Synchronized fun read(key: String): Map<String, Any>? {
    validate(key)
    val revision = db.rawQuery("SELECT revision FROM documents WHERE key=?", arrayOf(key)).use {
      if (!it.moveToFirst()) return null
      it.getLong(0)
    }
    val bytes = ByteArrayOutputStream()
    db.rawQuery("SELECT value FROM chunks WHERE key=? ORDER BY position", arrayOf(key)).use {
      while (it.moveToNext()) bytes.write(it.getBlob(0))
    }
    return mapOf("revision" to revision, "value" to bytes.toByteArray().toString(StandardCharsets.UTF_8))
  }
  @Synchronized fun write(key: String, expectedRevision: Long, value: String): Long {
    validate(key)
    val bytes = value.toByteArray(StandardCharsets.UTF_8)
    require(bytes.size <= 32 * 1024 * 1024) { "Penyimpanan tablet penuh. Sinkronkan transaksi sebelum melanjutkan." }
    db.beginTransaction()
    try {
      val current = db.rawQuery("SELECT revision FROM documents WHERE key=?", arrayOf(key)).use { if (it.moveToFirst()) it.getLong(0) else 0L }
      check(current == expectedRevision) { "Data tablet berubah. Muat ulang sebelum melanjutkan; transaksi tidak dihapus." }
      db.execSQL("DELETE FROM chunks WHERE key=?", arrayOf(key))
      var offset=0
      while(offset<bytes.size) {
        val end=minOf(offset+64*1024,bytes.size)
        db.execSQL("INSERT INTO chunks (key,position,value) VALUES (?,?,?)", arrayOf(key,offset/(64*1024),bytes.copyOfRange(offset,end)))
        offset=end
      }
      db.execSQL("INSERT OR REPLACE INTO documents (key,revision) VALUES (?,?)", arrayOf(key,current + 1))
      db.setTransactionSuccessful()
      return current + 1
    } finally { db.endTransaction() }
  }
}
