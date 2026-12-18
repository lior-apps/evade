package com.liorpolak.evade.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DoNotTouch
import androidx.compose.material.icons.outlined.OpenWith
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.evade.AppGraph
import uniffi.evade_core.EquippedCosmetics

private val SPEEDS =
    listOf(
        "Slow" to listOf("circle", "hexagon"),
        "Fast" to listOf("square", "diamond"),
        "Fastest" to listOf("triangle", "star"),
    )

/** How to play as a field guide: the game's own shapes carry it, words are cut to labels. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun InstructionsScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("Instructions")
    val skin = graph.model.data.commerce.equipped
    val scrollBehavior = TopAppBarDefaults.pinnedScrollBehavior()
    Column(Modifier.fillMaxSize().nestedScroll(scrollBehavior.nestedScrollConnection)) {
        EvadeTopBar("How to play", navigator, scrollBehavior)
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .screenColumn()
                .padding(top = Space.underBar, bottom = Space.section),
            verticalArrangement = Arrangement.spacedBy(Space.section),
        ) {
            Group("Controls") { Controls(skin) }
            Group("Hazards") { Hazards(skin) }
            Group("Octagons") { Octagons() }
            Group("Tips") { Tips() }
        }
    }
}

@Composable
private fun Controls(skin: EquippedCosmetics) {
    val art = rememberPlayfieldArt()
    val ink = MaterialTheme.colorScheme.onBackground
    Row(horizontalArrangement = Arrangement.spacedBy(Space.gutter)) {
        Tile("HOLD", ink, Modifier.weight(1f)) {
            Box(Modifier.size(30.dp).border(2.dp, ink.copy(alpha = 0.6f), CircleShape), contentAlignment = Alignment.Center) {
                HazardShape(skin.playerShape, art.color("player.${skin.playerColor}"), 14.dp)
            }
        }
        Tile("DRAG", ink, Modifier.weight(1f)) { Icon(Icons.Outlined.OpenWith, null) }
        Tile("LIFT ENDS RUN", MaterialTheme.colorScheme.error, Modifier.weight(1f)) { Icon(Icons.Outlined.DoNotTouch, null) }
    }
}

@Composable
private fun Hazards(skin: EquippedCosmetics) {
    val enemies = rememberPlayfieldArt().palette("enemy.${skin.enemyTheme}")
    Column(verticalArrangement = Arrangement.spacedBy(Space.gutter)) {
        SPEEDS.forEachIndexed { level, (label, shapes) ->
            Row(
                Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp)
                    .background(MaterialTheme.colorScheme.surface)
                    .padding(horizontal = Space.item)
                    .clearAndSetSemantics { contentDescription = "${shapes.joinToString(" and ")}: $label" },
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Space.item),
            ) {
                shapes.forEachIndexed { index, shape -> HazardShape(shape, enemies[(level * 2 + index) % enemies.size], 24.dp) }
                Text(label.uppercase(), style = Label, modifier = Modifier.weight(1f))
                SpeedMeter(level + 1)
            }
        }
    }
}

@Composable
private fun Octagons() {
    val art = rememberPlayfieldArt()
    Row(horizontalArrangement = Arrangement.spacedBy(Space.gutter)) {
        Octagon(art.color("booster"), "+10 · SHIELD\n3× FOR 5 S", "Green octagon", Boost, Modifier.weight(1f))
        Octagon(art.color("debuff"), "BIGGER HITBOX\nFROM 30 S ON", "Red octagon", MaterialTheme.colorScheme.error, Modifier.weight(1f))
    }
}

@Composable
private fun Tips() {
    Column(verticalArrangement = Arrangement.spacedBy(Space.small)) {
        listOf("Stay near the centre.", "Move early, not late.", "Boxed in? Grab a shield.").forEach {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.small)) {
                DiamondMark(10.dp)
                Text(it, style = MaterialTheme.typography.bodyLarge)
            }
        }
    }
}

@Composable
private fun Group(
    title: String,
    content: @Composable () -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(Space.small)) {
        GroupLabel(title)
        content()
    }
}

@Composable
private fun Tile(
    label: String,
    tint: Color,
    modifier: Modifier,
    icon: @Composable () -> Unit,
) {
    Column(
        modifier.heightIn(min = 88.dp).background(MaterialTheme.colorScheme.surface).padding(vertical = Space.small),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(Space.small, Alignment.CenterVertically),
    ) {
        androidx.compose.runtime.CompositionLocalProvider(androidx.compose.material3.LocalContentColor provides tint) { icon() }
        Text(
            label,
            color = tint,
            style = Label,
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
        )
    }
}

@Composable
private fun Octagon(
    color: Color,
    text: String,
    label: String,
    tint: Color,
    modifier: Modifier,
) {
    Column(
        modifier
            .background(MaterialTheme.colorScheme.surface)
            .padding(Space.item)
            .clearAndSetSemantics { contentDescription = "$label: ${text.replace("\n", ", ").lowercase()}" },
        verticalArrangement = Arrangement.spacedBy(Space.small),
    ) {
        HazardShape("octagon", color, 40.dp)
        Text(text, color = tint, style = Label)
    }
}
