package com.liorpolak.evade.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.HelpButton
import com.liorpolak.appkit.testId
import com.liorpolak.evade.UiIds

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun InstructionsScreen(navigator: AppNavigator) {
    LaunchedScreen("Instructions")
    Column(Modifier.fillMaxSize()) {
        TopAppBar(
            title = { Text("How to play") },
            navigationIcon = {
                IconButton(onClick = navigator::back) {
                    Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Back")
                }
            },
        )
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
                "Hold and drag to move. Lifting your finger ends the run. " +
                    "Keyboard arrows or WASD move. Space or Enter starts the run. " +
                    "Escape ends the run. Controllers use the left stick or direction pad. " +
                    "Press A to start or B to end.",
                helpId = UiIds.INSTRUCTIONS_HELP_CONTROLS,
            )
            InstructionBlock(
                "Enemies",
                "Shape shows speed. Colors warm as shapes age. Dodge until they leave the screen.",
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
                "Stay near the center for more escape routes. Yellow enemies are about to " +
                    "disappear. Prioritize shield boosters when surrounded. Dodge more shapes to earn more points.",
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
