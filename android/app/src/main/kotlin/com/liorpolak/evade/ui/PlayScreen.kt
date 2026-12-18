package com.liorpolak.evade.ui

import android.content.Intent
import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.text.style.TextAlign
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.testId
import com.liorpolak.evade.AppGraph
import com.liorpolak.evade.PlaySession
import com.liorpolak.evade.UiIds

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlayScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("Play")
    val activity = LocalActivity.current ?: return
    val scope = rememberCoroutineScope()
    val session = remember(graph, activity) { PlaySession(activity, graph.model, graph.shell, scope) }
    DisposableEffect(session) {
        session.bootstrap()
        onDispose { session.leave() }
    }
    LaunchedEffect(session.showContinue, session.showGameOver) {
        while (!session.showContinue && !session.showGameOver) {
            withFrameMillis { frame -> session.tick(frame) }
        }
    }
    LaunchedEffect(session.showContinue) {
        if (session.showContinue) session.continuation.startCountdown() else session.continuation.cancelCountdown()
    }

    // Full-screen field: no app bar or back arrow over a run.
    Column(Modifier.fillMaxSize()) {
        PlayArea(session, graph) {
            session.leave()
            navigator.back()
        }
    }

    ContinueDialog(session)
    GameOverDialog(session, graph, navigator)
}

private fun stateScore(session: PlaySession): Long = session.state?.score?.toLong() ?: 0L

@Composable
private fun ScoreOverlay(
    state: uniffi.evade_core.GameState?,
    onExit: () -> Unit,
) {
    Column(Modifier.fillMaxWidth().padding(Space.item)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(
                (state?.score?.toLong() ?: 0L).grouped(),
                color = Accent,
                style = Title,
                modifier = Modifier.testId(UiIds.PLAY_SCORE),
            )
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.small)) {
                if (state?.activeEffects?.shieldActive == true) Icon(Icons.Filled.Shield, contentDescription = "Shield", tint = Accent)
                if (state?.activeEffects?.multiplierActive == true) {
                    Text("×${state.activeEffects.multiplierValue.toInt()}", color = Accent, style = Title)
                }
                IconButton(onClick = onExit, modifier = Modifier.testId(UiIds.PLAY_EXIT)) {
                    Icon(Icons.Outlined.Close, contentDescription = "Exit", tint = Ink.copy(alpha = 0.8f))
                }
            }
        }
    }
}

@Composable
private fun ContinueDialog(session: PlaySession) {
    if (session.showContinue) {
        AlertDialog(
            onDismissRequest = {},
            title = { Text("Continue run", style = Title) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(Space.item)) {
                    Text("Watch an ad to continue.")
                    Text(
                        "${session.continuation.secondsLeft}",
                        color = AccentText,
                        style = Hero,
                        modifier = Modifier.testId(UiIds.PLAY_CONTINUE_COUNTDOWN),
                    )
                }
            },
            confirmButton = {
                Column(verticalArrangement = Arrangement.spacedBy(Space.gutter)) {
                    PrimaryButton("Watch ad to continue", UiIds.PLAY_CONTINUE, onClick = session.continuation::watchAd)
                    SecondaryButton("End run", UiIds.PLAY_GIVE_UP, onClick = session.continuation::giveUp)
                }
            },
            shape = RectangleShape,
        )
    }
}

@Composable
private fun GameOverDialog(
    session: PlaySession,
    graph: AppGraph,
    navigator: AppNavigator,
) {
    val activity = LocalActivity.current ?: return
    if (session.showGameOver) {
        val score = stateScore(session)
        val best = maxOf(graph.model.bestScore, score)
        val diamonds = session.diamondsEarned
        AlertDialog(
            onDismissRequest = {},
            title = { Text("Game over", style = Title, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center) },
            text = { GameOverScore(score, best, diamonds) },
            shape = RectangleShape,
            confirmButton = {
                Column(verticalArrangement = Arrangement.spacedBy(Space.gutter)) {
                    PrimaryButton("Retry", UiIds.PLAY_RETRY, onClick = session::retry)
                    Row(horizontalArrangement = Arrangement.spacedBy(Space.gutter)) {
                        SecondaryButton("Share score", UiIds.PLAY_SHARE, Modifier.weight(1f)) {
                            val send =
                                Intent(Intent.ACTION_SEND)
                                    .setType("text/plain")
                                    .putExtra(Intent.EXTRA_TEXT, "I scored $score in Evade.")
                            activity.startActivity(Intent.createChooser(send, "Share score"))
                        }
                        SecondaryButton("Menu", UiIds.PLAY_MENU, Modifier.weight(1f)) {
                            session.leave()
                            navigator.back()
                        }
                    }
                }
            },
        )
    }
}

@Composable
private fun GameOverScore(
    score: Long,
    best: Long,
    diamonds: Long,
) {
    Column(
        Modifier.fillMaxWidth(),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(Space.small),
    ) {
        Text(score.grouped(), color = AccentText, style = Hero, modifier = Modifier.testId(UiIds.PLAY_FINAL_SCORE))
        Text(
            "Best ${best.grouped()}",
            style = Title,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.testId(UiIds.PLAY_BEST),
        )
        if (diamonds > 0) {
            Text(
                "+${diamonds.grouped()} diamonds",
                color = AccentText,
                style = Title,
                modifier = Modifier.testId(UiIds.PLAY_DIAMONDS_EARNED),
            )
        }
    }
}

@Composable
private fun androidx.compose.foundation.layout.ColumnScope.PlayArea(
    session: PlaySession,
    graph: AppGraph,
    onExit: () -> Unit,
) {
    Box(
        Modifier
            .weight(1f)
            .fillMaxWidth()
            .testId(UiIds.PLAY_SCREEN)
            .onSizeChanged { session.ensureArcade(it.width.toDouble(), it.height.toDouble()) }
            .pointerInput(Unit) {
                detectDragGestures(
                    onDragStart = { offset -> session.touchMoved(offset.x.toDouble(), offset.y.toDouble()) },
                    onDrag = { change, _ ->
                        change.consume()
                        session.touchMoved(change.position.x.toDouble(), change.position.y.toDouble())
                    },
                    onDragEnd = { session.touchEnded() },
                    onDragCancel = { session.touchEnded() },
                )
            },
    ) {
        val state = session.state
        Playfield(state, graph.model.data.commerce.equipped, session.trail)
        ScoreOverlay(state, onExit)
        if (!session.touching && state?.isGameOver != true && state?.hasStarted != true) {
            Text(
                "Hold and drag to play",
                Modifier.align(Alignment.Center),
                style = Title,
                color = Ink,
            )
        }
    }
}
