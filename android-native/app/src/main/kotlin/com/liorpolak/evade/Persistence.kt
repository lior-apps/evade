package com.liorpolak.evade

import android.content.Context
import uniffi.evade_core.AppData
import uniffi.evade_core.LegacyKeys
import uniffi.evade_core.evadeDataFromJson
import uniffi.evade_core.evadeDataToJson
import uniffi.evade_core.evadeDefaultFlags
import uniffi.evade_core.evadeMigrate
import uniffi.evade_core.evadeShouldMigrate
import java.io.File

/** One `evade.json` under app files. Runs the AsyncStorage migrator once when the file is missing. */
class Persistence(
    private val file: File,
) {
    companion object {
        fun standard(context: Context): Persistence = Persistence(File(context.filesDir, "evade.json"))
    }

    private val nativeExists: Boolean get() = file.exists()

    fun load(): AppData {
        val existing = if (nativeExists) file.readText(Charsets.UTF_8) else null
        // RN AsyncStorage lives in SQLite; full key dump lands in a later slice.
        val legacy = LegacyKeys(null, null, null, null, null)
        val flags = evadeDefaultFlags()
        if (evadeShouldMigrate(nativeExists, legacy)) {
            val result = evadeMigrate(legacy, existing, flags)
            save(result.data)
            return result.data
        }
        return evadeDataFromJson(existing.orEmpty())
    }

    fun save(value: AppData) {
        file.writeText(evadeDataToJson(value), Charsets.UTF_8)
    }
}
