package com.liorpolak.evade

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteException
import android.util.AtomicFile
import android.util.Log
import androidx.core.content.edit
import androidx.core.util.writeBytes
import com.liorpolak.appkit.Monetization
import uniffi.app_kit.monetizationToJson
import uniffi.evade_core.AppData
import uniffi.evade_core.LegacyKeys
import uniffi.evade_core.evadeDataFromJson
import uniffi.evade_core.evadeDataToJson
import uniffi.evade_core.evadeDefaultFlags
import uniffi.evade_core.evadeMigrate
import uniffi.evade_core.evadeShouldMigrate
import java.io.File

/** Import the previous app's AsyncStorage once. Never write to the original database. */
class Persistence(
    private val context: Context,
) {
    private val file = AtomicFile(File(context.filesDir, "evade.json"))

    fun load(): AppData {
        if (file.baseFile.exists()) return evadeDataFromJson(file.readFully().decodeToString())
        val legacy = legacyStore()
        if (legacy == null || !evadeShouldMigrate(false, legacy)) return evadeDataFromJson("")
        val result = evadeMigrate(legacy, null, evadeDefaultFlags())
        context.getSharedPreferences("evade", Context.MODE_PRIVATE).edit {
            putString(Monetization.KEY, monetizationToJson(result.monetization))
        }
        if (result.warnings.isEmpty()) save(result.data)
        return result.data
    }

    fun save(value: AppData) {
        file.writeBytes(evadeDataToJson(value).encodeToByteArray())
    }

    private fun legacyStore(): LegacyKeys? {
        val source = context.getDatabasePath("RKStorage")
        if (!source.isFile) return null
        return try {
            // The default Android corruption handler deletes the database.
            val db =
                SQLiteDatabase.openDatabase(source.path, null, SQLiteDatabase.OPEN_READONLY) {
                    Log.w("Evade", "Unable to read the previous game's database")
                }
            db.use {
                legacyKeys { key ->
                    db.rawQuery("SELECT value FROM catalystLocalStorage WHERE key = ?", arrayOf(key)).use { rows ->
                        if (rows.moveToFirst()) rows.getString(0) else null
                    }
                }
            }
        } catch (error: SQLiteException) {
            Log.w("Evade", "Could not read saved game", error)
            null
        }
    }
}

internal fun legacyKeys(value: (String) -> String?): LegacyKeys =
    LegacyKeys(
        commerce = value("evade-commerce"),
        settings = value("evade-settings"),
        highscores = value("evade-highscores"),
        purchases = value("evade-purchases"),
        runAdPolicy = value("evade-run-ad-policy"),
    )
