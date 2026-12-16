package com.liorpolak.evade.ui

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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

@Composable
fun MainMenuScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("MainMenu")
    val model = graph.model
    Column(
        Modifier
            .fillMaxSize()
            .padding(horizontal = 20.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text("Evade", style = MaterialTheme.typography.displayLarge.copy(fontSize = 48.sp))
            Spacer(Modifier.weight(1f))
            TextButton(onClick = { navigator.open(ShopKey) }, modifier = Modifier.testId(UiIds.MENU_BALANCE)) {
                Text("${model.balance} ◆", color = Accent)
            }
        }
        if (model.bestScore > 0) {
            Text("Best ${model.bestScore}", color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.testId(UiIds.MENU_BEST))
        }
        Spacer(Modifier.weight(1f))
        Box(
            Modifier
                .fillMaxWidth()
                .height(220.dp)
                .border(2.dp, MaterialTheme.colorScheme.onBackground.copy(alpha = 0.35f), RoundedCornerShape(4.dp)),
            contentAlignment = Alignment.Center,
        ) {
            Text("Dodge the hazards", color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Spacer(Modifier.weight(1f))
        MenuActions(navigator)
        Spacer(Modifier.height(8.dp))
    }
}

@Composable
internal fun LaunchedScreen(name: String) {
    androidx.compose.runtime.LaunchedEffect(name) {
        Telemetry.screen(name, "Evade")
    }
}

@Composable
private fun MenuActions(navigator: AppNavigator) {
    Button(
        onClick = { navigator.open(PlayKey) },
        modifier =
            Modifier
                .fillMaxWidth()
                .height(56.dp)
                .testId(UiIds.MENU_PLAY),
    ) { Text("Play") }
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        OutlinedButton(onClick = { navigator.open(ShopKey) }, modifier = Modifier.weight(1f).testId(UiIds.MENU_SHOP)) {
            Text("Shop")
        }
        OutlinedButton(onClick = { navigator.open(ScoresKey) }, modifier = Modifier.weight(1f).testId(UiIds.MENU_SCORES)) {
            Text("High scores")
        }
    }
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        OutlinedButton(onClick = { navigator.open(InstructionsKey) }, modifier = Modifier.weight(1f).testId(UiIds.MENU_INSTRUCTIONS)) {
            Text("How to play")
        }
        OutlinedButton(onClick = { navigator.open(SettingsKey) }, modifier = Modifier.weight(1f).testId(UiIds.MENU_SETTINGS)) {
            Text("Settings")
        }
    }
}
