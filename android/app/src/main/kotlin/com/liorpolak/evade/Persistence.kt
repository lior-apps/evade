package com.liorpolak.evade

import android.content.Context
import android.util.AtomicFile
import androidx.core.util.writeBytes
import uniffi.evade_core.AppData
import uniffi.evade_core.evadeDataFromJson
import uniffi.evade_core.evadeDataToJson
import java.io.File

class Persistence(
    context: Context,
) {
    private val file = AtomicFile(File(context.filesDir, "evade.json"))

    fun load(): AppData {
        val json = if (file.baseFile.exists()) file.readFully().decodeToString() else "{}"
        return evadeDataFromJson(json)
    }

    fun save(value: AppData) {
        file.writeBytes(evadeDataToJson(value).encodeToByteArray())
    }
}
