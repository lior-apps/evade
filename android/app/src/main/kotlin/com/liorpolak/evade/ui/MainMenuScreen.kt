package com.liorpolak.evade.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.Telemetry
import com.liorpolak.appkit.testId
import com.liorpolak.evade.AppGraph
import com.liorpolak.evade.UiIds

private val BACKDROP = HazardCrossing.field(15, 0.04f)

/**
 * Hazard-field menu (DESIGN.md): drifting hazards, the headline wordmark upper left, then a full-width stack at the
 * bottom: primary Play, and Shop, High scores, How to play and Settings as full-width secondary buttons under it.
 */
@Composable
fun MainMenuScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("MainMenu")
    val model = graph.model
    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        HazardField(BACKDROP, model.data.commerce.equipped, radius = 16.dp, alpha = 0.22f)
        // Landscape phones and large type: the column scrolls instead of clipping the stack; otherwise it fills the
        // screen and SpaceBetween keeps the buttons at the bottom.
        BoxWithConstraints(Modifier.fillMaxSize()) {
            Column(
                Modifier
                    .verticalScroll(rememberScrollState())
                    .heightIn(min = maxHeight)
                    .screenColumn()
                    .padding(vertical = Space.item),
                verticalArrangement = Arrangement.SpaceBetween,
            ) {
                MenuHeader(graph, navigator)
                Column(Modifier.padding(top = Space.section), verticalArrangement = Arrangement.spacedBy(Space.small)) {
                    PrimaryButton("Play", UiIds.MENU_PLAY) { navigator.open(PlayKey) }
                    MenuButton("Shop", UiIds.MENU_SHOP) { navigator.open(ShopKey) }
                    MenuButton("High scores", UiIds.MENU_SCORES) { navigator.open(ScoresKey) }
                    MenuButton("How to play", UiIds.MENU_INSTRUCTIONS) { navigator.open(InstructionsKey) }
                    MenuButton("Settings", UiIds.MENU_SETTINGS) { navigator.open(SettingsKey) }
                }
            }
        }
    }
}

@Composable
private fun MenuHeader(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    val model = graph.model
    Column {
        Row(Modifier.fillMaxWidth()) {
            Text("Evade", style = Headline, modifier = Modifier.alignByBaseline())
            Spacer(Modifier.weight(1f))
            TextButton(onClick = { navigator.open(ShopKey) }, modifier = Modifier.alignByBaseline().testId(UiIds.MENU_BALANCE)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.gutter)) {
                    DiamondMark(14.dp)
                    Text(model.balance.grouped(), color = AccentText, style = Title)
                }
            }
        }
        if (model.bestScore > 0) {
            Text(
                "Best ${model.bestScore.grouped()}",
                color = AccentText,
                style = Title,
                modifier = Modifier.testId(UiIds.MENU_BEST),
            )
        }
    }
}

/** A full-width secondary button on a ground fill, so the drifting hazards pass behind the label. */
@Composable
private fun MenuButton(
    title: String,
    id: String,
    onClick: () -> Unit,
) {
    SecondaryButton(title, id, Modifier.background(MaterialTheme.colorScheme.background), onClick)
}

@Composable
internal fun LaunchedScreen(name: String) {
    androidx.compose.runtime.LaunchedEffect(name) {
        Telemetry.screen(name, "Evade")
    }
}
