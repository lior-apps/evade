package com.liorpolak.evade.ui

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
import androidx.compose.ui.unit.sp
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.Telemetry
import com.liorpolak.appkit.testId
import com.liorpolak.evade.AppGraph
import com.liorpolak.evade.UiIds

private val BACKDROP = HazardCrossing.field(15, 0.04f)

/** Hazard-field menu (DESIGN.md): drifting hazards, 64 sp title upper left, compact secondary row, 72 dp Play. */
@Composable
fun MainMenuScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("MainMenu")
    val model = graph.model
    Box(Modifier.fillMaxSize()) {
        HazardField(BACKDROP, model.data.commerce.equipped, radius = 16.dp, alpha = 0.22f)
        Column(Modifier.fillMaxSize().padding(horizontal = 24.dp, vertical = 16.dp)) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text("Evade", style = MaterialTheme.typography.displayLarge.copy(fontSize = 64.sp))
                Spacer(Modifier.weight(1f))
                TextButton(onClick = { navigator.open(ShopKey) }, modifier = Modifier.testId(UiIds.MENU_BALANCE)) {
                    Text("◆ ${model.balance}", color = Accent, style = MaterialTheme.typography.titleMedium)
                }
            }
            if (model.bestScore > 0) {
                Text(
                    "Best ${model.bestScore}",
                    color = Accent,
                    style = MaterialTheme.typography.headlineMedium,
                    modifier = Modifier.testId(UiIds.MENU_BEST),
                )
            }
            Spacer(Modifier.weight(1f))
            PrimaryButton("Play", UiIds.MENU_PLAY) { navigator.open(PlayKey) }
            FlowRow(Modifier.fillMaxWidth().padding(top = 8.dp)) {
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
