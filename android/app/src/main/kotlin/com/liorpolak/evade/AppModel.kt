package com.liorpolak.evade

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import uniffi.app_kit.Record
import uniffi.evade_core.AppData
import uniffi.evade_core.CosmeticCategory
import uniffi.evade_core.HighscoreEntry
import uniffi.evade_core.evadeAddShards
import uniffi.evade_core.evadeApplyPurchaseGrant
import uniffi.evade_core.evadeApplySyncRecords
import uniffi.evade_core.evadeBuyCosmetic
import uniffi.evade_core.evadeCaptureProgress
import uniffi.evade_core.evadeEquipCosmetic
import uniffi.evade_core.evadePutScore
import uniffi.evade_core.evadePutSetting
import uniffi.evade_core.evadeResetProgress
import uniffi.evade_core.evadeShardsFromScore

/** Holds core `AppData`, persists it, and exposes settings the menus edit. */
class AppModel(
    private val persistence: Persistence,
) {
    var data: AppData by mutableStateOf(persistence.load())
        private set

    var appearance: String by mutableStateOf(data.settings.appearance)
        private set

    private var accountSync: EvadeAccountSync? = null

    val balance: Long get() = data.commerce.balance
    val bestScore: Long get() = data.highscores.firstOrNull()?.score ?: 0L
    val highscores: List<HighscoreEntry> get() = data.highscores

    fun bindAccountSync(sync: EvadeAccountSync) {
        accountSync = sync
    }

    var handedness: String
        get() = data.settings.handedness
        set(value) {
            data = data.copy(settings = data.settings.copy(handedness = value))
            putSetting("handedness")
        }

    var musicEnabled: Boolean
        get() = data.settings.musicEnabled
        set(value) {
            data = data.copy(settings = data.settings.copy(musicEnabled = value))
            putSetting("musicEnabled")
        }

    var soundtrack: String
        get() = data.settings.soundtrack
        set(value) {
            data = data.copy(settings = data.settings.copy(soundtrack = value))
            putSetting("soundtrack")
        }

    var sfxEnabled: Boolean
        get() = data.settings.sfxEnabled
        set(value) {
            data = data.copy(settings = data.settings.copy(sfxEnabled = value))
            putSetting("sfxEnabled")
        }

    var hapticsEnabled: Boolean
        get() = data.settings.hapticsEnabled
        set(value) {
            data = data.copy(settings = data.settings.copy(hapticsEnabled = value))
            putSetting("hapticsEnabled")
        }

    fun updateAppearance(wire: String) {
        appearance = wire
        data = data.copy(settings = data.settings.copy(appearance = wire))
        persist()
    }

    fun persist() {
        persistence.save(data)
    }

    fun replace(next: AppData) {
        data = next
        appearance = next.settings.appearance
        persist()
    }

    /** Credit a RevenueCat / Play consumable once by transaction id. */
    fun applyPurchaseGrant(
        id: String,
        shards: Long,
    ): Long {
        val result = evadeApplyPurchaseGrant(data, id, shards)
        replace(result.data)
        accountSync?.noteLocalChange()
        return result.credited
    }

    /** Credit diamonds earned from a finished run and mirror the score into sync records. */
    fun grantScoreShards(
        score: Long,
        txId: String,
        dateIso: String,
    ): Long {
        val now = System.currentTimeMillis().toULong()
        replace(evadePutScore(data, score, dateIso, now))
        val amount = evadeShardsFromScore(score)
        if (amount <= 0L) {
            accountSync?.noteLocalChange()
            return 0L
        }
        replace(evadeAddShards(data, amount, "score", txId))
        accountSync?.noteLocalChange()
        return amount
    }

    fun buyCosmetic(
        category: CosmeticCategory,
        id: String,
    ): Boolean {
        val now = System.currentTimeMillis().toULong()
        val tx = "tx:cosmetic:${category.name.lowercase()}-$id-$now"
        val result = evadeBuyCosmetic(data, category, id, tx, now)
        replace(result.data)
        if (result.bought) accountSync?.noteLocalChange()
        return result.bought
    }

    fun equipCosmetic(
        category: CosmeticCategory,
        id: String,
    ) {
        val now = System.currentTimeMillis().toULong()
        replace(evadeEquipCosmetic(data, category, id, now))
        accountSync?.noteLocalChange()
    }

    fun resetProgress() {
        val now = System.currentTimeMillis().toULong()
        val captured = evadeCaptureProgress(data, now)
        val deleted = resetTombstones(captured.commerce.records, now)
        replace(evadeApplySyncRecords(evadeResetProgress(captured), deleted))
        accountSync?.noteLocalChange()
    }

    private fun putSetting(key: String) {
        val now = System.currentTimeMillis().toULong()
        replace(evadePutSetting(data, key, now))
        accountSync?.noteLocalChange()
    }
}

internal fun resetTombstones(
    records: List<Record>,
    now: ULong,
): List<Record> =
    records
        .filter { !it.deleted && (it.id.startsWith("score:") || it.id.startsWith("setting:")) }
        .map {
            val stamp = maxOf(now, minOf(it.updatedAtMs, ULong.MAX_VALUE - 1uL) + 1uL)
            Record(it.id, stamp, true, "")
        }

fun AppModel.isOwned(
    category: CosmeticCategory,
    id: String,
): Boolean = ownedList(category).contains(id)

fun AppModel.equippedId(category: CosmeticCategory): String {
    val equipped = data.commerce.equipped
    return when (category) {
        CosmeticCategory.PLAYER_COLOR -> equipped.playerColor
        CosmeticCategory.PLAYER_SHAPE -> equipped.playerShape
        CosmeticCategory.PLAYER_TRAIL -> equipped.playerTrail
        CosmeticCategory.PLAYER_GLOW -> equipped.playerGlow
        CosmeticCategory.ENEMY_THEME -> equipped.enemyTheme
        CosmeticCategory.BACKGROUND_THEME -> equipped.backgroundTheme
    }
}

private fun AppModel.ownedList(category: CosmeticCategory): List<String> {
    val owned = data.commerce.owned
    return when (category) {
        CosmeticCategory.PLAYER_COLOR -> owned.playerColor
        CosmeticCategory.PLAYER_SHAPE -> owned.playerShape
        CosmeticCategory.PLAYER_TRAIL -> owned.playerTrail
        CosmeticCategory.PLAYER_GLOW -> owned.playerGlow
        CosmeticCategory.ENEMY_THEME -> owned.enemyTheme
        CosmeticCategory.BACKGROUND_THEME -> owned.backgroundTheme
    }
}
