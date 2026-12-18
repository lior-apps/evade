package com.liorpolak.evade.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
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

/** Hazard-field menu (DESIGN.md): drifting hazards, the headline wordmark upper left, compact secondary row, primary Play. */
@Composable
fun MainMenuScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("MainMenu")
    val model = graph.model
    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        HazardField(BACKDROP, model.data.commerce.equipped, radius = 16.dp, alpha = 0.22f)
        Column(Modifier.fillMaxSize().screenColumn().padding(vertical = Space.item)) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text("Evade", style = Headline)
                Spacer(Modifier.weight(1f))
                TextButton(onClick = { navigator.open(ShopKey) }, modifier = Modifier.testId(UiIds.MENU_BALANCE)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.gutter)) {
                        DiamondMark(14.dp)
                        Text("${model.balance}", color = AccentText, style = Title)
                    }
                }
            }
            if (model.bestScore > 0) {
                Text(
                    "Best ${model.bestScore}",
                    color = AccentText,
                    style = Title,
                    modifier = Modifier.testId(UiIds.MENU_BEST),
                )
            }
            Spacer(Modifier.weight(1f))
            PrimaryButton("Play", UiIds.MENU_PLAY) { navigator.open(PlayKey) }
            FlowRow(Modifier.fillMaxWidth().padding(top = Space.small)) {
                MenuLink("Shop", UiIds.MENU_SHOP) { navigator.open(ShopKey) }
                MenuLink("High scores", UiIds.MENU_SCORES) { navigator.open(ScoresKey) }
                MenuLink("How to play", UiIds.MENU_INSTRUCTIONS) { navigator.open(InstructionsKey) }
                MenuLink("Settings", UiIds.MENU_SETTINGS) { navigator.open(SettingsKey) }
            }
        }
    }
}

@Composable
private fun MenuLink(
    title: String,
    id: String,
    onClick: () -> Unit,
) {
    TextButton(onClick, Modifier.heightIn(min = 48.dp).testId(id)) {
        Text(title, color = MaterialTheme.colorScheme.onBackground, style = MaterialTheme.typography.titleSmall)
    }
}

@Composable
internal fun LaunchedScreen(name: String) {
    androidx.compose.runtime.LaunchedEffect(name) {
        Telemetry.screen(name, "Evade")
    }
}
