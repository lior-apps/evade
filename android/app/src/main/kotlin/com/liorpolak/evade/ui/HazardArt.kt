package com.liorpolak.evade.ui

import android.provider.Settings
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.testId
import uniffi.evade_core.EquippedCosmetics
import uniffi.evade_core.Position

/** One of the game's outlines (`Playfield.properties`), so the menus draw the field's own art. */
@Composable
fun HazardShape(
    name: String,
    color: Color,
    size: Dp,
    modifier: Modifier = Modifier,
) {
    val art = rememberPlayfieldArt()
    Canvas(modifier.size(size).clearAndSetSemantics {}) {
        paint(art, name, Position(this.size.width / 2.0, this.size.height / 2.0), this.size.minDimension / 2, color)
    }
}

/** The tracked, muted Barlow label over a group of content. */
@Composable
fun GroupLabel(text: String) {
    Text(
        text.uppercase(),
        style = Label,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.semantics { heading() },
    )
}

/** Three bars, filled up to `level`: how fast a hazard moves. */
@Composable
fun SpeedMeter(
    level: Int,
    tint: Color = MaterialTheme.colorScheme.onBackground,
) {
    Row(Modifier.clearAndSetSemantics {}, horizontalArrangement = Arrangement.spacedBy(3.dp)) {
        repeat(3) { bar ->
            Box(Modifier.width(16.dp).height(6.dp).background(if (bar < level) tint else tint.copy(alpha = 0.18f)))
        }
    }
}

/** The diamond currency mark, drawn with the field's diamond outline. */
@Composable
fun DiamondMark(size: Dp = 16.dp) {
    HazardShape("diamond", Accent, size)
}

private val ENEMY_SHAPES = listOf("hexagon", "diamond", "triangle", "star")
private val ENEMY_SPOTS = listOf(0.12f to 0.3f, 0.86f to 0.24f, 0.72f to 0.74f, 0.2f to 0.76f)
private const val TRAIL_POINTS = 8
private const val TRAIL_STEP = 0.55f
private const val GLOW_SCALE = 1.9f

/**
 * A still slice of the field drawn with a loadout: its ground, the player with trail and glow, and the enemy palette
 * when [showsEnemies]. The shop's loadout strip and every shop tile use it.
 */
@Composable
fun LoadoutPreview(
    selection: EquippedCosmetics,
    modifier: Modifier = Modifier,
    showsEnemies: Boolean = true,
    playerRadius: Dp = 18.dp,
) {
    val art = rememberPlayfieldArt()
    val player = art.color("player.${selection.playerColor}")
    val glow = glowColor(selection.playerGlow, player, GLOW_TIME)
    Canvas(modifier.clearAndSetSemantics {}) {
        drawRect(art.color("ground.${selection.backgroundTheme}"))
        if (showsEnemies) {
            val enemies = art.palette("enemy.${selection.enemyTheme}")
            ENEMY_SHAPES.forEachIndexed { index, shape ->
                val (x, y) = ENEMY_SPOTS[index]
                val spot = Position(x * size.width.toDouble(), y * size.height.toDouble())
                paint(art, shape, spot, size.minDimension * 0.1f, enemies[index % enemies.size])
            }
        }
        val radius = playerRadius.toPx()
        val center = Position(size.width / 2.0 + radius, size.height / 2.0)
        val trail = (0 until TRAIL_POINTS).map { Position(center.x - (TRAIL_POINTS - it) * radius * TRAIL_STEP, center.y) }
        drawTrail(art, selection, trail, radius, player)
        glow?.let {
            // The same aura as the field (Playfield.kt): a radial fade around the player.
            val point = Offset(center.x.toFloat(), center.y.toFloat())
            drawCircle(Brush.radialGradient(listOf(it, Color.Transparent), point, radius * GLOW_SCALE), radius * GLOW_SCALE, point)
        }
        paint(art, selection.playerShape, center, radius, player)
    }
}

private const val GLOW_TIME = 300f

/**
 * A hazard crossing its rect from one side to the opposite one, as in a run. [from] and [to] are unit points on the
 * edges (0 or 1 on one axis); a shape starts and ends just outside the rect, so it pops in from that side.
 */
data class HazardCrossing(
    val shape: String,
    /** Crossings per second. */
    val speed: Float,
    val phase: Float,
    val from: Offset,
    val to: Offset,
) {
    fun center(
        seconds: Float,
        width: Float,
        height: Float,
        radius: Float,
    ): Position {
        val progress = (seconds * speed + phase) % 1f
        val x = from.x + (to.x - from.x) * progress
        val y = from.y + (to.y - from.y) * progress
        // 0 and 1 land one radius past the edge.
        return Position((x * (width + 2 * radius) - radius).toDouble(), (y * (height + 2 * radius) - radius).toDouble())
    }

    companion object {
        private const val GOLDEN = 0.618f

        /** How far along the opposite side a crossing leaves, so no path runs straight across. */
        private const val EXIT_SHIFT = 0.35f
        private const val SIDES = 4

        /**
         * The game's speed classes (How to play): circles and hexagons slow, squares and diamonds fast, triangles and
         * stars fastest, as multiples of the slow speed.
         */
        private val SHAPES =
            listOf("hexagon" to 1f, "diamond" to 1.6f, "triangle" to 2.4f, "star" to 2.4f, "square" to 1.6f, "circle" to 1f)

        /**
         * [count] crossings from every side in turn, lanes spread by the golden ratio, no random source. [speed] is the
         * slow class's crossings per second.
         */
        fun field(
            count: Int,
            speed: Float,
        ): List<HazardCrossing> =
            List(count) { index ->
                val lane = (index + 1) * GOLDEN % 1f
                val exit = (lane + EXIT_SHIFT) % 1f
                val (from, to) =
                    when (index % SIDES) {
                        0 -> Offset(0f, lane) to Offset(1f, exit)
                        1 -> Offset(lane, 0f) to Offset(exit, 1f)
                        2 -> Offset(1f, lane) to Offset(0f, exit)
                        else -> Offset(lane, 1f) to Offset(exit, 0f)
                    }
                val (shape, pace) = SHAPES[index % SHAPES.size]
                HazardCrossing(shape, speed * pace, lane, from, to)
            }
    }
}

/** Seconds since this composable appeared; stays at 0 when the system's animations are off. */
@Composable
fun rememberFieldSeconds(): Float {
    val context = LocalContext.current
    val still = remember(context) { Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f }
    val millis by produceState(0L, still) {
        if (still) return@produceState
        val start = withFrameMillis { it }
        while (true) withFrameMillis { value = it - start }
    }
    return millis / 1000f
}

/**
 * Hazards crossing the rect from every side in the equipped enemy colours: the main menu's backdrop and the onboarding
 * dodge step. Still when animations are off.
 */
@Composable
fun HazardField(
    crossings: List<HazardCrossing>,
    skin: EquippedCosmetics,
    modifier: Modifier = Modifier,
    radius: Dp = 20.dp,
    alpha: Float = 1f,
) {
    val art = rememberPlayfieldArt()
    val enemies = art.palette("enemy.${skin.enemyTheme}")
    val seconds = rememberFieldSeconds()
    Canvas(modifier.fillMaxSize().clipToBounds().clearAndSetSemantics {}) {
        val px = radius.toPx()
        crossings.forEachIndexed { index, crossing ->
            val center = crossing.center(seconds, size.width, size.height, px)
            paint(art, crossing.shape, center, px, enemies[index % enemies.size].copy(alpha = alpha))
        }
    }
}

/** The one yellow action on a screen: Play, Next, Retry, Watch ad. */
@Composable
fun PrimaryButton(
    label: String,
    testId: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Box(
        modifier
            .fillMaxWidth()
            .height(72.dp)
            .background(Accent)
            .clickable(role = Role.Button, onClick = onClick)
            .testId(testId),
        contentAlignment = Alignment.Center,
    ) {
        Text(label, color = OnAccent, style = Title)
    }
}

/** Every other action: a square ink outline with the display label. Leaderboard, Share score, Menu, End run. */
@Composable
fun SecondaryButton(
    label: String,
    testId: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    val ink = MaterialTheme.colorScheme.onBackground
    Box(
        modifier
            .fillMaxWidth()
            .heightIn(min = 52.dp)
            .border(2.dp, ink)
            .clickable(role = Role.Button, onClick = onClick)
            .testId(testId),
        contentAlignment = Alignment.Center,
    ) {
        Text(label.uppercase(), color = ink, style = Label)
    }
}

/** The one banner (DESIGN.md "Art"): a still slice of the field, content width, 5:2, square corners. */
@Composable
fun FieldBanner(
    equipped: EquippedCosmetics,
    modifier: Modifier = Modifier,
) {
    LoadoutPreview(equipped, modifier.fillMaxWidth().aspectRatio(Art.BANNER))
}

/** The screen column: readable width, centred, with the screen margin. Apply after scrolling. */
fun Modifier.screenColumn(): Modifier =
    fillMaxWidth()
        .wrapContentWidth(Alignment.CenterHorizontally)
        .widthIn(max = Space.content)
        .padding(horizontal = Space.margin)
