package com.liorpolak.evade.ui

import androidx.compose.ui.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Test
import uniffi.evade_core.EnemyShape

class PlayfieldTest {
    private val art = requireNotNull(javaClass.getResourceAsStream("/Playfield.properties")).use { PlayfieldArt(it) }

    @Test
    fun eachEnemyHasADistinctOutline() {
        val shapes = EnemyShape.entries.map { art.vertices(it.name.lowercase()) }
        assertEquals(6, shapes.distinct().size)
        assertEquals(10, art.vertices("star").size)
        assertEquals(8, art.vertices("octagon").size)
        assertEquals(3, art.vertices("triangle").size)
    }

    @Test
    fun equippedPaintChangesTheField() {
        assertNotEquals(art.color("player.green"), art.color("player.cyan"))
        assertNotEquals(art.color("ground.ocean"), art.color("ground.dark"))
        assertNotEquals(art.palette("enemy.spooky"), art.palette("enemy.classic"))
        assertNotEquals(art.palette("trail.fire"), art.palette("trail.rainbow"))
        assertNull(glowColor("none", Color.Green, 0f))
        assertNotEquals(glowColor("pulse", Color.Green, 0f), glowColor("pulse", Color.Green, 100f))
        assertNotEquals(glowColor("rgb", Color.Green, 0f), glowColor("rgb", Color.Green, 100f))
    }
}
