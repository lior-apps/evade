package com.liorpolak.evade

import com.liorpolak.appkit.AccountSyncing
import com.liorpolak.appkit.Accounts
import uniffi.app_kit.Record
import uniffi.evade_core.evadeApplySyncRecords
import uniffi.evade_core.evadeCaptureProgress

/** Syncs commerce records under `users/{uid}/evade/state/records/{id}` (Evade 1.x path). */
class EvadeAccountSync(
    private val model: AppModel,
) : AccountSyncing {
    private var accounts: Accounts? = null

    override val syncs = "scores, diamonds, cosmetics and settings"
    override val collections: List<String> = listOf("records")

    fun attach(accounts: Accounts?) {
        this.accounts = accounts
    }

    override suspend fun loadLocal(collection: String): List<Record> {
        val now = System.currentTimeMillis().toULong()
        model.replace(evadeCaptureProgress(model.data, now))
        return model.data.commerce.records
    }

    override suspend fun applyLocal(
        collection: String,
        records: List<Record>,
    ) {
        if (records.isEmpty()) return
        model.replace(evadeApplySyncRecords(model.data, records))
    }

    fun noteLocalChange() {
        accounts?.localChanged()
    }
}
