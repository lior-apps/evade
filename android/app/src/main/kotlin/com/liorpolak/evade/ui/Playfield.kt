package com.liorpolak.evade.ui

import android.provider.Settings
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import uniffi.evade_core.EquippedCosmetics
import uniffi.evade_core.GameState
import uniffi.evade_core.Position
import uniffi.evade_core.evadeEnemyRadius
import uniffi.evade_core.evadePlayerRadius
import java.io.InputStream
import java.util.Properties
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

private fun Position.center(): Offset = Offset(x.toFloat(), y.toFloat())

private fun DrawScope.paint(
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

private fun DrawScope.drawTrail(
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
    val assets = LocalContext.current.assets
    val art = remember(assets) { assets.open("Playfield.properties").use { PlayfieldArt(it) } }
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
        state.boosters.forEach { paint(art, OCTAGON, it.position, PICKUP_RADIUS, art.color("booster")) }
        state.debuffs.forEach { paint(art, OCTAGON, it.position, PICKUP_RADIUS, art.color("debuff")) }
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

private val DRIFT_SHAPES = listOf("triangle", "square", "diamond", "hexagon", "star").flatMap { listOf(it, it, it) }
private const val DRIFT_ALPHA = 0.22f
private const val DRIFT_SPEED = 0.00002f
private const val GOLDEN = 0.618f

/** The equipped hazards drifting down behind the main menu; still when animations are off. */
@Composable
fun HazardDrift(
    skin: EquippedCosmetics,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    val art = remember(context) { context.assets.open("Playfield.properties").use { PlayfieldArt(it) } }
    val enemies = art.palette("enemy.${skin.enemyTheme}")
    val still = remember(context) { Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f }
    val time by produceState(0L, still) { if (!still) while (true) withFrameMillis { value = it } }
    Canvas(modifier.fillMaxSize()) {
        val margin = 40.dp.toPx()
        DRIFT_SHAPES.forEachIndexed { index, shape ->
            val seed = index + 1f
            // Golden-ratio spread keeps the shapes apart without a random source.
            val x = (seed * GOLDEN) % 1f * size.width
            val y = ((seed * 0.37f) + time * DRIFT_SPEED * (1 + seed * 0.1f)) % 1f * (size.height + 2 * margin) - margin
            val radius = (12 + seed * 0.8f).dp.toPx()
            paint(art, shape, Position(x.toDouble(), y.toDouble()), radius, enemies[index % enemies.size].copy(alpha = DRIFT_ALPHA))
        }
    }
}
