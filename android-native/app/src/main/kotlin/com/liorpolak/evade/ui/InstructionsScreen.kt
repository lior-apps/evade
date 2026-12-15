package com.liorpolak.evade.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.HelpButton
import com.liorpolak.appkit.testId
import com.liorpolak.evade.UiIds

@Composable
fun InstructionsScreen(navigator: AppNavigator) {
    LaunchedScreen("Instructions")
    Column(Modifier.fillMaxSize()) {
        EvadeTopBar("How to play", navigator)
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(20.dp),
        ) {
            InstructionBlock(
                "Goal",
                "Survive as long as possible by evading enemies.",
            )
            InstructionBlock(
                "Controls",
                "Hold and drag to move. Lifting your finger ends the run.",
                helpId = UiIds.INSTRUCTIONS_HELP_CONTROLS,
            )
            InstructionBlock(
                "Enemies",
                "Circles and hexagons are slow. Squares and diamonds move faster. Triangles and stars are fastest.",
            )
            InstructionBlock(
                "Boosters",
                "Green octagons appear periodically. Collect them for power-ups: " +
                    "+10 bonus points, shield to survive one hit, and 3x score for 5 seconds.",
                helpId = UiIds.INSTRUCTIONS_HELP_SHIELD,
            )
            InstructionBlock(
                "Debuffs",
                "Red octagons appear after 30 seconds. Avoid them or your hitbox enlarges for 3 seconds.",
                helpId = UiIds.INSTRUCTIONS_HELP_ENLARGE,
            )
            InstructionBlock(
                "Tips",
                "Stay near the center for more escape routes. Move away before hazards " +
                    "reach you. Prioritize shield boosters when surrounded. Dodge more shapes to earn more points.",
                helpId = UiIds.INSTRUCTIONS_HELP_TIPS,
            )
        }
    }
}

@Composable
private fun InstructionBlock(
    title: String,
    body: String,
    helpId: String? = null,
) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(
            Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            if (helpId != null) {
                HelpButton(title, body, Modifier.testId(helpId), description = "Help")
            }
        }
        Text(body, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}
