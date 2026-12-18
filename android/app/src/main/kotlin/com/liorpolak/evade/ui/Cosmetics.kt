package com.liorpolak.evade.ui

import uniffi.evade_core.CosmeticCategory
import uniffi.evade_core.EquippedCosmetics

/** This loadout with one item swapped in: what a shop tile previews. */
fun EquippedCosmetics.with(
    category: CosmeticCategory,
    id: String,
): EquippedCosmetics =
    when (category) {
        CosmeticCategory.PLAYER_COLOR -> copy(playerColor = id)
        CosmeticCategory.PLAYER_SHAPE -> copy(playerShape = id)
        CosmeticCategory.PLAYER_TRAIL -> copy(playerTrail = id)
        CosmeticCategory.PLAYER_GLOW -> copy(playerGlow = id)
        CosmeticCategory.ENEMY_THEME -> copy(enemyTheme = id)
        CosmeticCategory.BACKGROUND_THEME -> copy(backgroundTheme = id)
    }

internal fun categoryTitle(category: CosmeticCategory): String =
    when (category) {
        CosmeticCategory.PLAYER_COLOR -> "Colors"
        CosmeticCategory.PLAYER_SHAPE -> "Shapes"
        CosmeticCategory.PLAYER_TRAIL -> "Trails"
        CosmeticCategory.PLAYER_GLOW -> "Glow"
        CosmeticCategory.ENEMY_THEME -> "Enemies"
        CosmeticCategory.BACKGROUND_THEME -> "Background"
    }

internal fun CosmeticCategory.wireName(): String =
    when (this) {
        CosmeticCategory.PLAYER_COLOR -> "playerColor"
        CosmeticCategory.PLAYER_SHAPE -> "playerShape"
        CosmeticCategory.PLAYER_TRAIL -> "playerTrail"
        CosmeticCategory.PLAYER_GLOW -> "playerGlow"
        CosmeticCategory.ENEMY_THEME -> "enemyTheme"
        CosmeticCategory.BACKGROUND_THEME -> "backgroundTheme"
    }
