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
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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

    Column(Modifier.fillMaxSize()) {
        TopAppBar(
            title = { Text("Play") },
            navigationIcon = {
                IconButton(
                    onClick = {
                        session.leave()
                        navigator.back()
                    },
                    modifier = Modifier.testId(UiIds.PLAY_EXIT),
                ) {
                    Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Exit")
                }
            },
        )
        PlayArea(session, graph)
    }

    ContinueDialog(session)
    GameOverDialog(session, graph, navigator)
}

private fun stateScore(session: PlaySession): Long = session.state?.score?.toLong() ?: 0L

@Composable
private fun ScoreOverlay(state: uniffi.evade_core.GameState?) {
    Column(Modifier.fillMaxWidth().padding(16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(
                "${state?.score?.toInt() ?: 0}",
                color = Accent,
                fontSize = 32.sp,
                modifier = Modifier.testId(UiIds.PLAY_SCORE),
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (state?.activeEffects?.shieldActive == true) Text("🛡", color = Accent)
                if (state?.activeEffects?.multiplierActive == true) {
                    Text("×${state.activeEffects.multiplierValue.toInt()}", color = Accent)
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
            title = { Text("Continue run") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("Watch an ad to continue.")
                    Text(
                        "${session.continuation.secondsLeft}",
                        color = Accent,
                        fontSize = 48.sp,
                        modifier = Modifier.testId(UiIds.PLAY_CONTINUE_COUNTDOWN),
                    )
                }
            },
            confirmButton = {
                Button(onClick = session.continuation::watchAd, modifier = Modifier.testId(UiIds.PLAY_CONTINUE)) {
                    Text("Watch ad to continue")
                }
            },
            dismissButton = {
                TextButton(onClick = session.continuation::giveUp, modifier = Modifier.testId(UiIds.PLAY_GIVE_UP)) {
                    Text("End run")
                }
            },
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
            title = { Text("Game over") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("$score", color = Accent, fontSize = 64.sp, modifier = Modifier.testId(UiIds.PLAY_FINAL_SCORE))
                    Text("Best $best", modifier = Modifier.testId(UiIds.PLAY_BEST))
                    if (diamonds > 0) {
                        Text("+$diamonds diamonds", color = Accent, modifier = Modifier.testId(UiIds.PLAY_DIAMONDS_EARNED))
                    }
                }
            },
            confirmButton = {
                Column {
                    TextButton(
                        onClick = {
                            val send =
                                Intent(Intent.ACTION_SEND)
                                    .setType("text/plain")
                                    .putExtra(Intent.EXTRA_TEXT, "I scored $score in Evade.")
                            activity.startActivity(Intent.createChooser(send, "Share score"))
                        },
                        modifier = Modifier.testId(UiIds.PLAY_SHARE),
                    ) { Text("Share score") }
                    Button(onClick = session::retry, modifier = Modifier.testId(UiIds.PLAY_RETRY)) { Text("Retry") }
                    TextButton(
                        onClick = {
                            session.leave()
                            navigator.back()
                        },
                        modifier = Modifier.testId(UiIds.PLAY_MENU),
                    ) { Text("Menu") }
                }
            },
        )
    }
}

@Composable
private fun androidx.compose.foundation.layout.ColumnScope.PlayArea(
    session: PlaySession,
    graph: AppGraph,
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
        ScoreOverlay(state)
        if (!session.touching && state?.isGameOver != true && state?.hasStarted != true) {
            Text(
                "Hold and drag to play",
                Modifier.align(Alignment.Center),
                style = MaterialTheme.typography.titleLarge,
                color = Color.White,
            )
        }
    }
}
