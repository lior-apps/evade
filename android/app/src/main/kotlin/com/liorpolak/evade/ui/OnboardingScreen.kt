package com.liorpolak.evade.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.OpenInFull
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.liorpolak.appkit.TestTags
import com.liorpolak.appkit.TutorialState
import com.liorpolak.appkit.testId
import kotlinx.coroutines.launch
import uniffi.evade_core.EquippedCosmetics
import uniffi.evade_core.Position
import kotlin.math.sin

private const val STEPS = 4

/**
 * First-run onboarding (DESIGN.md "Onboarding"): four full-screen steps, each a small live field drawn with the
 * equipped skin. The kit's [TutorialState] keeps seen/replay and the test tags; Play on the last step starts a run.
 */
@Composable
fun OnboardingScreen(
    tutorial: TutorialState,
    skin: EquippedCosmetics,
    onPlay: () -> Unit,
) {
    LaunchedScreen("Onboarding")
    val pager = rememberPagerState { STEPS }
    val scope = rememberCoroutineScope()
    val last = pager.currentPage == STEPS - 1
    BackHandler { tutorial.skip() }
    Column(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .safeDrawingPadding(),
    ) {
        StepTabs(pager.currentPage, onSkip = tutorial::skip) { scope.launch { pager.animateScrollToPage(it) } }
        HorizontalPager(pager, Modifier.weight(1f)) { page -> OnboardingPage(page, skin) }
        PrimaryButton(if (last) "Play" else "Next", TestTags.TUTORIAL_NEXT, Modifier.padding(horizontal = 24.dp).padding(bottom = 8.dp)) {
            if (last) {
                tutorial.skip()
                onPlay()
            } else {
                scope.launch { pager.animateScrollToPage(pager.currentPage + 1) }
            }
        }
    }
}

/** One segment per step, lit up to the current one, and Skip until the last step. */
@Composable
private fun StepTabs(
    current: Int,
    onSkip: () -> Unit,
    onOpen: (Int) -> Unit,
) {
    val last = current == STEPS - 1
    Row(Modifier.padding(horizontal = 24.dp), verticalAlignment = Alignment.CenterVertically) {
        repeat(STEPS) { index ->
            Box(
                Modifier
                    .weight(1f)
                    .heightIn(min = 48.dp)
                    .clickable(role = Role.Tab) { onOpen(index) }
                    .semantics { contentDescription = "Step ${index + 1} of $STEPS" },
                contentAlignment = Alignment.Center,
            ) {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 3.dp)
                        .height(4.dp)
                        .background(if (index <= current) Accent else MaterialTheme.colorScheme.onBackground.copy(alpha = 0.15f)),
                )
            }
        }
        TextButton(onClick = onSkip, enabled = !last, modifier = Modifier.testId(TestTags.TUTORIAL_SKIP)) {
            Text("Skip", color = if (last) Color.Transparent else MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

private val DETAILS =
    listOf(
        "Lift your finger and the run ends.",
        "Shapes come from every side. Triangles and stars are fastest.",
        "Green octagons give points, a shield or 3× score.",
        "Every 100 points earns a diamond for the shop.",
    )

@Composable
private fun headline(page: Int): AnnotatedString {
    val danger = MaterialTheme.colorScheme.error
    return buildAnnotatedString {
        when (page) {
            0 -> {
                append("HOLD\n& DRAG")
            }

            1 -> {
                append("DODGE\nTHE SHAPES")
            }

            2 -> {
                append("GREEN HELPS.\n")
                withStyle(SpanStyle(color = danger)) { append("RED HURTS.") }
            }

            else -> {
                append("SCORE BUYS\n")
                withStyle(SpanStyle(color = Accent)) { append("STYLE") }
            }
        }
    }
}

@Composable
private fun OnboardingPage(
    page: Int,
    skin: EquippedCosmetics,
) {
    Column(Modifier.fillMaxSize().padding(horizontal = 24.dp).padding(top = 16.dp)) {
        // The live field above each step, drawn with the equipped skin; still when animations are off.
        Box(
            Modifier
                .fillMaxWidth()
                .weight(1f, fill = false)
                .heightIn(min = 200.dp, max = 380.dp)
                .background(rememberPlayfieldArt().color("ground.${skin.backgroundTheme}"))
                .clearAndSetSemantics {},
            contentAlignment = Alignment.Center,
        ) {
            when (page) {
                0 -> MoveStage(skin)
                1 -> DodgeStage(skin)
                2 -> PickupsStage()
                else -> DiamondsStage()
            }
        }
        Text(
            headline(page),
            color = MaterialTheme.colorScheme.onBackground,
            style = display(60).copy(lineHeight = 56.sp),
            modifier =
                Modifier
                    .padding(top = 28.dp)
                    .semantics { heading() }
                    .testId(TestTags.tutorialStep(page + 1)),
        )
        Text(
            DETAILS[page],
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 10.dp),
        )
        Spacer(Modifier.height(16.dp))
    }
}

private val CROSSINGS = HazardCrossing.field(5, 0.18f)

@Composable
private fun MoveStage(skin: EquippedCosmetics) {
    val art = rememberPlayfieldArt()
    val time = rememberFieldSeconds()
    val player = art.color("player.${skin.playerColor}")
    Canvas(Modifier.fillMaxSize()) {
        val y = size.height / 2
        drawLine(
            Ink.copy(alpha = 0.18f),
            Offset(size.width * 0.14f, y),
            Offset(size.width * 0.86f, y),
            strokeWidth = 2.dp.toPx(),
            pathEffect = PathEffect.dashPathEffect(floatArrayOf(6.dp.toPx(), 6.dp.toPx())),
        )
        val center = Offset(size.width / 2 + sin(time * 2.2f) * size.width * 0.28f, y)
        drawCircle(Ink.copy(alpha = 0.12f), 34.dp.toPx(), center)
        drawCircle(Ink.copy(alpha = 0.55f), 34.dp.toPx(), center, style = Stroke(2.dp.toPx()))
        paint(art, skin.playerShape, Position(center.x.toDouble(), center.y.toDouble()), 18.dp.toPx(), player)
    }
}

@Composable
private fun DodgeStage(skin: EquippedCosmetics) {
    val player = rememberPlayfieldArt().color("player.${skin.playerColor}")
    Column(Modifier.fillMaxSize()) {
        Box(Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
            HazardField(CROSSINGS, skin)
            HazardShape(skin.playerShape, player, 30.dp)
        }
        Row(
            Modifier.fillMaxWidth().height(44.dp).background(Color.Black.copy(alpha = 0.3f)),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            listOf("SLOW", "FAST", "FASTEST").forEachIndexed { index, label ->
                Row(
                    Modifier.weight(1f),
                    horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(label, color = Ink, style = display(16).copy(letterSpacing = 1.sp))
                    SpeedMeter(index + 1, Ink)
                }
            }
        }
    }
}

@Composable
private fun PickupsStage() {
    val art = rememberPlayfieldArt()
    val pulse = 1 + 0.08f * sin(rememberFieldSeconds() * 3.5f)
    Row(Modifier.fillMaxSize(), verticalAlignment = Alignment.CenterVertically) {
        Pickup(art.color("booster"), Icons.Filled.Add, listOf("+10 POINTS", "SHIELD", "3× SCORE"), pulse, Modifier.weight(1f))
        Box(Modifier.width(1.dp).fillMaxHeight().background(Ink.copy(alpha = 0.1f)))
        Pickup(
            art.color("debuff"),
            Icons.Filled.OpenInFull,
            listOf("BIGGER HITBOX", "FOR 3 SECONDS"),
            2 - pulse,
            Modifier.weight(1f),
            Danger,
        )
    }
}

@Composable
private fun DiamondsStage() {
    val art = rememberPlayfieldArt()
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("100", color = Ink, style = display(104).copy(lineHeight = 100.sp))
            Text("PTS", color = Ink.copy(alpha = 0.7f), style = display(22), modifier = Modifier.padding(bottom = 16.dp))
        }
        Icon(Icons.Filled.ArrowDownward, null, tint = Ink.copy(alpha = 0.7f))
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            DiamondMark(52.dp)
            Text("1", color = Accent, style = display(92).copy(lineHeight = 92.sp))
        }
        Row(Modifier.padding(top = 18.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            listOf("cyan", "pink", "orange", "purple", "ice").forEach {
                Box(Modifier.size(22.dp).background(art.color("player.$it"), CircleShape))
            }
        }
    }
}

@Composable
private fun Pickup(
    color: Color,
    icon: ImageVector,
    lines: List<String>,
    scale: Float,
    modifier: Modifier,
    text: Color = color,
) {
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Box(Modifier.scale(scale), contentAlignment = Alignment.Center) {
            HazardShape("octagon", color, 96.dp)
            Icon(icon, null, tint = Color.Black, modifier = Modifier.size(36.dp))
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
            lines.forEach { Text(it, color = text, style = display(18).copy(letterSpacing = 0.8.sp)) }
        }
    }
}
