package com.liorpolak.evade.ui

import android.text.format.DateUtils
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.testId
import com.liorpolak.evade.AppGraph
import com.liorpolak.evade.UiIds
import uniffi.evade_core.HighscoreEntry
import java.time.Instant

/** Your best run as the hero, then each run against it. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HighScoresScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("HighScores")
    val scores = graph.model.highscores
    val scrollBehavior = TopAppBarDefaults.pinnedScrollBehavior()
    Column(Modifier.fillMaxSize().nestedScroll(scrollBehavior.nestedScrollConnection)) {
        EvadeTopBar("High scores", navigator, scrollBehavior)
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .screenColumn()
                .padding(top = Space.underBar, bottom = Space.section),
        ) {
            val best = scores.firstOrNull()
            if (best == null) {
                Empty(graph, navigator)
            } else {
                Hero(best)
                Spacer(Modifier.height(Space.small))
                scores.drop(1).forEachIndexed { offset, entry -> ScoreRow(offset + 1, entry, best.score) }
            }
        }
    }
}

@Composable
private fun Hero(best: HighscoreEntry) {
    Box(
        Modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.surface)
            .clipToBounds()
            .clearAndSetSemantics { contentDescription = "Best score ${best.score}, ${relative(best.date)}" }
            .testId(UiIds.scoresRow(0)),
    ) {
        HazardShape("star", Accent.copy(alpha = 0.12f), 150.dp, Modifier.align(Alignment.TopEnd).offset(26.dp, (-18).dp))
        Column(Modifier.padding(Space.item)) {
            GroupLabel("Your best")
            Text(best.score.grouped(), color = AccentText, style = Hero, maxLines = 1)
            Text(relative(best.date), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun ScoreRow(
    index: Int,
    entry: HighscoreEntry,
    best: Long,
) {
    val ink = MaterialTheme.colorScheme.onBackground
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp)
            .clearAndSetSemantics { contentDescription = "Rank ${index + 1}, ${entry.score}, ${relative(entry.date)}" }
            .testId(UiIds.scoresRow(index)),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Space.item),
    ) {
        Text(
            "%02d".format(index + 1),
            style = Label,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.widthIn(min = 28.dp),
        )
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(Space.gutter)) {
            Row(verticalAlignment = Alignment.Bottom) {
                Text(entry.score.grouped(), style = Title, modifier = Modifier.weight(1f))
                Text(relative(entry.date), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Box(Modifier.fillMaxWidth().height(3.dp).background(ink.copy(alpha = 0.08f))) {
                Box(
                    Modifier
                        .fillMaxWidth(entry.score.toFloat() / best.coerceAtLeast(1))
                        .height(3.dp)
                        .background(ink.copy(alpha = if (index == 1) 0.9f else 0.4f)),
                )
            }
        }
    }
    Box(Modifier.fillMaxWidth().height(1.dp).background(ink.copy(alpha = 0.08f)))
}

@Composable
private fun Empty(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    Column(verticalArrangement = Arrangement.spacedBy(Space.item)) {
        FieldBanner(graph.model.data.commerce.equipped)
        Text("NO RUNS YET", style = Headline)
        PrimaryButton("Play", "scores.play") { navigator.open(PlayKey) }
    }
}

private fun relative(raw: String): String =
    try {
        DateUtils.getRelativeTimeSpanString(Instant.parse(raw).toEpochMilli()).toString()
    } catch (_: Exception) {
        raw
    }
