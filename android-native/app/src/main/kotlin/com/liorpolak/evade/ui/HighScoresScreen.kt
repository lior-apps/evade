package com.liorpolak.evade.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.testId
import com.liorpolak.evade.AppGraph
import com.liorpolak.evade.UiIds
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HighScoresScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("HighScores")
    val scores = graph.model.highscores
    Column(Modifier.fillMaxSize()) {
        TopAppBar(
            title = { Text("High scores") },
            navigationIcon = {
                IconButton(onClick = navigator::back) {
                    Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Back")
                }
            },
        )
        if (scores.isEmpty()) {
            Text(
                "No scores yet. Play a run.",
                Modifier.padding(24.dp),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        } else {
            LazyColumn(Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
                itemsIndexed(scores) { index, entry ->
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .padding(vertical = 12.dp)
                            .testId(UiIds.scoresRow(index)),
                    ) {
                        Text("${index + 1}.", color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text("${entry.score}", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(start = 12.dp))
                        Spacer(Modifier.weight(1f))
                        Text(
                            formatDate(entry.date),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }
    }
}

private val display: DateTimeFormatter =
    DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT).withZone(ZoneId.systemDefault())

private fun formatDate(raw: String): String =
    try {
        display.format(Instant.parse(raw))
    } catch (_: Exception) {
        raw
    }
