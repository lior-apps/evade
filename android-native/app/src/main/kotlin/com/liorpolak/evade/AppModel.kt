package com.liorpolak.evade

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import uniffi.evade_core.AppData
import uniffi.evade_core.CosmeticCategory
import uniffi.evade_core.HighscoreEntry
import uniffi.evade_core.evadeAddShards
import uniffi.evade_core.evadeApplyPurchaseGrant
import uniffi.evade_core.evadeBuyCosmetic
import uniffi.evade_core.evadeEquipCosmetic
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

    val balance: Long get() = data.commerce.balance
    val bestScore: Long get() = data.highscores.firstOrNull()?.score ?: 0L
    val highscores: List<HighscoreEntry> get() = data.highscores

    var handedness: String
        get() = data.settings.handedness
        set(value) {
            data = data.copy(settings = data.settings.copy(handedness = value))
            persist()
        }

    var musicEnabled: Boolean
        get() = data.settings.musicEnabled
        set(value) {
            data = data.copy(settings = data.settings.copy(musicEnabled = value))
            persist()
        }

    var soundtrack: String
        get() = data.settings.soundtrack
        set(value) {
            data = data.copy(settings = data.settings.copy(soundtrack = value))
            persist()
        }

    var sfxEnabled: Boolean
        get() = data.settings.sfxEnabled
        set(value) {
            data = data.copy(settings = data.settings.copy(sfxEnabled = value))
            persist()
        }

    var hapticsEnabled: Boolean
        get() = data.settings.hapticsEnabled
        set(value) {
            data = data.copy(settings = data.settings.copy(hapticsEnabled = value))
            persist()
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
        return result.credited
    }

    /** Credit diamonds earned from a finished run. */
    fun grantScoreShards(
        score: Long,
        txId: String,
    ): Long {
        val amount = evadeShardsFromScore(score)
        if (amount <= 0L) return 0L
        replace(evadeAddShards(data, amount, "score", txId))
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
        return result.bought
    }

    fun equipCosmetic(
        category: CosmeticCategory,
        id: String,
    ) {
        val now = System.currentTimeMillis().toULong()
        replace(evadeEquipCosmetic(data, category, id, now))
    }

    fun isOwned(
        category: CosmeticCategory,
        id: String,
    ): Boolean = ownedList(category).contains(id)

    fun equippedId(category: CosmeticCategory): String {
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

    fun resetProgress() {
        val kept = data.commerce
        var next = evadeResetProgress(data)
        next = next.copy(commerce = kept)
        replace(next)
    }

    private fun ownedList(category: CosmeticCategory): List<String> {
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
}
