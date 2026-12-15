package com.liorpolak.evade

import com.liorpolak.appkit.parseLaunchOptions
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ShellGlueTest {
    @Test
    fun uiIdsMatchIosAccessibilityContract() {
        assertEquals("menu.play", UiIds.MENU_PLAY)
        assertEquals("menu.settings", UiIds.MENU_SETTINGS)
        assertEquals("shop.pack.shards_100", UiIds.shopPack("shards_100"))
        assertEquals("shop.cosmetic.playerColor.green", UiIds.shopCosmetic("playerColor", "green"))
        assertEquals("play.continue", UiIds.PLAY_CONTINUE)
        assertEquals("play.exit", UiIds.PLAY_EXIT)
        assertEquals("play.menu", UiIds.PLAY_MENU)
        assertEquals("play.finalScore", UiIds.PLAY_FINAL_SCORE)
        assertEquals("play.best", UiIds.PLAY_BEST)
        assertEquals("play.share", UiIds.PLAY_SHARE)
        assertEquals("settings.reset", UiIds.SETTINGS_RESET)
        assertEquals("scores.row.0", UiIds.scoresRow(0))
    }

    @Test
    fun asyncStorageKeysMatchLegacyGame() {
        val keys = legacyKeys { it }
        assertEquals("evade-commerce", keys.commerce)
        assertEquals("evade-settings", keys.settings)
        assertEquals("evade-highscores", keys.highscores)
        assertEquals("evade-purchases", keys.purchases)
        assertEquals("evade-run-ad-policy", keys.runAdPolicy)
    }

    @Test
    fun uitestLaunchArgumentDisablesAdsAndAnalytics() {
        val options = parseLaunchOptions(mapOf("uitest" to "1"), debug = true)
        assertTrue(options.uiTest)
        assertFalse(options.pro)
    }
}
