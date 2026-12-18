package com.liorpolak.evade.ui

import android.provider.Settings
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import uniffi.evade_core.EquippedCosmetics
import uniffi.evade_core.GameState
import uniffi.evade_core.Position
import uniffi.evade_core.evadeEnemyRadius
import uniffi.evade_core.evadePlayerRadius
import java.io.InputStream
import java.util.Properties
import kotlin.math.PI
import kotlin.math.sin

private const val PICKUP_RADIUS = 28f
private const val SHIELD_MARGIN = 6f
private const val SHIELD_WIDTH = 3f
private const val GHOST_SCALE = 0.85f
private const val PARTICLE_SCALE = 0.22f
private const val TRAIL_SCALE = 0.5f
private const val GHOST_OPACITY = 0.35f
private const val TRAIL_OPACITY = 0.85f
private const val GLOW_SCALE = 1.9f
private const val PULSE_PERIOD = 200f
private const val RGB_PERIOD = 3000f
private const val FULL_CIRCLE = 360f
private const val PICKUP_PERIOD_MS = 900f
private const val PICKUP_GROW = 0.14f
private const val PICKUP_GLOW_SCALE = 1.9f
private const val PICKUP_GLOW = 0.5f
private const val PICKUP_GLOW_SWING = 0.25f
private const val PICKUP_GLOW_FADE = 0.45f
private const val CIRCLE = "circle"
private const val OCTAGON = "octagon"

/** Normalized artwork shared by the two native canvases. */
internal class PlayfieldArt(
    input: InputStream,
) {
    private val definitions = Properties().apply { load(input) }
    private val colors =
        definitions.stringPropertyNames().filterNot { it.startsWith("shape.") }.associateWith { key ->
            definitions.getProperty(key).split(',').map { Color("FF$it".toLong(16)) }
        }
    private val shapes =
        definitions.stringPropertyNames().filter { it.startsWith("shape.") }.associateWith { key ->
            definitions.getProperty(key).split(' ').map {
                val (x, y) = it.split(',')
                Offset(x.toFloat(), y.toFloat())
            }
        }

    fun vertices(shape: String): List<Offset> = shapes["shape.$shape"].orEmpty()

    fun palette(key: String): List<Color> = colors[key] ?: listOf(if (key.startsWith("ground.")) Color.Black else Color.White)

    fun color(key: String): Color = palette(key).first()
}

/** True when the system's animations are off (Android's Reduce Motion). */
@Composable
fun rememberAnimationsOff(): Boolean {
    val context = LocalContext.current
    return remember(context) { Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f }
}

/** The shared artwork, read once per composition from the bundled `Playfield.properties`. */
@Composable
internal fun rememberPlayfieldArt(): PlayfieldArt {
    val assets = LocalContext.current.assets
    return remember(assets) { assets.open("Playfield.properties").use { PlayfieldArt(it) } }
}

private fun Position.center(): Offset = Offset(x.toFloat(), y.toFloat())

internal fun DrawScope.paint(
    art: PlayfieldArt,
    shape: String,
    position: Position,
    radius: Float,
    color: Color,
) {
    val vertices = art.vertices(shape)
    val center = position.center()
    if (vertices.isEmpty()) {
        drawCircle(color, radius, center)
    } else {
        val path = Path()
        vertices.forEachIndexed { index, vector ->
            val point = center + vector * radius
            if (index == 0) path.moveTo(point.x, point.y) else path.lineTo(point.x, point.y)
        }
        path.close()
        drawPath(path, color)
    }
}

/** -1..1 over [PICKUP_PERIOD_MS] of play time, so pickups hold still while a dialog is up. iOS uses the same numbers. */
internal fun pickupPulse(playTimeMs: Float): Float = sin(playTimeMs / PICKUP_PERIOD_MS * 2f * PI.toFloat())

/**
 * Pickups twinkle (owner, 2026-12-18): the octagon grows and shrinks with a soft glow of its own colour that breathes
 * with it. A radial gradient, not a blur, so it stays two fills per pickup.
 */
internal fun DrawScope.paintPickup(
    art: PlayfieldArt,
    position: Position,
    color: Color,
    pulse: Float,
) {
    val radius = PICKUP_RADIUS * (1f + PICKUP_GROW * pulse)
    val glowRadius = radius * PICKUP_GLOW_SCALE
    val strength = PICKUP_GLOW + PICKUP_GLOW_SWING * pulse
    val center = position.center()
    val glow =
        Brush.radialGradient(
            listOf(color.copy(alpha = strength), color.copy(alpha = strength * PICKUP_GLOW_FADE), Color.Transparent),
            center,
            glowRadius,
        )
    drawCircle(glow, glowRadius, center)
    paint(art, OCTAGON, position, radius, color)
}

internal fun glowColor(
    style: String,
    player: Color,
    time: Float,
): Color? =
    when (style) {
        "constant" -> player
        "pulse" -> player.copy(alpha = 0.6f + 0.4f * sin(time / PULSE_PERIOD))
        "rgb" -> Color.hsv(time % RGB_PERIOD / RGB_PERIOD * FULL_CIRCLE, 1f, 1f)
        else -> null
    }

internal fun DrawScope.drawTrail(
    art: PlayfieldArt,
    skin: EquippedCosmetics,
    trail: List<Position>,
    radius: Float,
    player: Color,
) {
    val style = skin.playerTrail
    if (style == "none") return
    val ghost = style == "ghost"
    val scale =
        when (style) {
            "ghost" -> GHOST_SCALE
            "particle" -> PARTICLE_SCALE
            else -> TRAIL_SCALE
        }
    val opacity = if (ghost) GHOST_OPACITY else TRAIL_OPACITY
    val colors = if (style == "rainbow" || style == "fire") art.palette("trail.$style") else listOf(player)
    trail.forEachIndexed { index, position ->
        val fraction = (index + 1f) / trail.size
        val tint = colors[(fraction * colors.size).toInt().coerceAtMost(colors.lastIndex)]
        paint(art, if (ghost) skin.playerShape else CIRCLE, position, radius * scale * fraction, tint.copy(alpha = fraction * opacity))
    }
}

@Composable
fun Playfield(
    state: GameState?,
    skin: EquippedCosmetics,
    trail: List<Position>,
) {
    val art = rememberPlayfieldArt()
    // Animations off (the system's Reduce Motion): the pickups keep their glow and stop pulsing.
    val still = rememberAnimationsOff()
    val playerRadius = remember { evadePlayerRadius().toFloat() }
    val enemyRadius = remember { evadeEnemyRadius().toFloat() }
    Canvas(Modifier.fillMaxSize()) {
        drawRect(art.color("ground.${skin.backgroundTheme}"))
        if (state == null) return@Canvas
        val effects = state.activeEffects
        val radius = playerRadius * if (effects.enlargeActive) effects.enlargeScale.toFloat() else 1f
        val player = art.color("player.${skin.playerColor}")
        drawTrail(art, skin, trail, radius, player)
        val enemies = art.palette("enemy.${skin.enemyTheme}")
        state.enemies.forEach {
            val color = enemies[it.colorVariant.toInt() % enemies.size]
            paint(art, it.shape.name.lowercase(), it.position, enemyRadius, color)
        }
        val pulse = if (still) 0f else pickupPulse(state.playTime.toFloat())
        state.boosters.forEach { paintPickup(art, it.position, art.color("booster"), pulse) }
        state.debuffs.forEach { paintPickup(art, it.position, art.color("debuff"), pulse) }
        val center = state.playerPosition.center()
        glowColor(skin.playerGlow, player, state.playTime.toFloat())?.let {
            val size = radius * GLOW_SCALE
            val glow = Brush.radialGradient(listOf(it, Color.Transparent), center, size)
            drawCircle(glow, size, center)
        }
        paint(art, skin.playerShape, state.playerPosition, radius, player)
        if (effects.shieldActive) drawCircle(Accent, radius + SHIELD_MARGIN, center, style = Stroke(SHIELD_WIDTH))
    }
}
