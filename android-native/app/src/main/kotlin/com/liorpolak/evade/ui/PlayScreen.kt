package com.liorpolak.evade.ui

import android.content.Intent
import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.Canvas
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
import androidx.compose.ui.geometry.Offset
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
import uniffi.evade_core.evadeEnemyRadius
import uniffi.evade_core.evadePlayerRadius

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
        if (session.showContinue) session.startContinueCountdown() else session.cancelContinueCountdown()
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
            Canvas(Modifier.fillMaxSize()) {
                if (state == null) return@Canvas
                val playerR =
                    evadePlayerRadius().toFloat() *
                        if (state.activeEffects.enlargeActive) state.activeEffects.enlargeScale.toFloat() else 1f
                val enemyR = evadeEnemyRadius().toFloat()
                state.enemies.forEach { enemy ->
                    drawCircle(
                        color = enemyColor(enemy.colorVariant),
                        radius = enemyR,
                        center = Offset(enemy.position.x.toFloat(), enemy.position.y.toFloat()),
                    )
                }
                state.boosters.forEach { booster ->
                    drawCircle(
                        color = BoosterFill,
                        radius = 18f,
                        center = Offset(booster.position.x.toFloat(), booster.position.y.toFloat()),
                    )
                }
                state.debuffs.forEach { debuff ->
                    drawCircle(
                        color = DebuffFill,
                        radius = 18f,
                        center = Offset(debuff.position.x.toFloat(), debuff.position.y.toFloat()),
                    )
                }
                val pos = state.playerPosition
                drawCircle(color = Accent, radius = playerR, center = Offset(pos.x.toFloat(), pos.y.toFloat()))
            }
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
            if (!session.touching && state?.isGameOver != true && state?.hasStarted != true) {
                Text(
                    "Touch to start",
                    Modifier.align(Alignment.Center),
                    style = MaterialTheme.typography.titleLarge,
                )
            }
        }
    }

    if (session.showContinue) {
        AlertDialog(
            onDismissRequest = {},
            title = { Text("Continue run") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("Watch an ad to continue.")
                    Text(
                        "${session.continueSecondsLeft}",
                        color = Accent,
                        fontSize = 48.sp,
                        modifier = Modifier.testId(UiIds.PLAY_CONTINUE_COUNTDOWN),
                    )
                }
            },
            confirmButton = {
                Button(onClick = session::watchContinue, modifier = Modifier.testId(UiIds.PLAY_CONTINUE)) {
                    Text("Watch ad to continue")
                }
            },
            dismissButton = {
                TextButton(onClick = session::giveUp, modifier = Modifier.testId(UiIds.PLAY_GIVE_UP)) {
                    Text("End run")
                }
            },
        )
    }

    if (session.showGameOver) {
        val score = stateScore(session)
        val best = maxOf(graph.model.bestScore, score)
        val diamonds = session.diamondsEarned
        AlertDialog(
            onDismissRequest = {},
            title = { Text("Game over") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    // Expo Maestro still uses results.*; native iOS uses play.*.
                    Text("$score", color = Accent, fontSize = 64.sp, modifier = Modifier.testId(UiIds.RESULTS_SCORE))
                    Text("Best $best", modifier = Modifier.testId(UiIds.RESULTS_BEST))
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
                        modifier = Modifier.testId(UiIds.RESULTS_SHARE),
                    ) { Text("Share score") }
                    Button(onClick = session::retry, modifier = Modifier.testId(UiIds.PLAY_RETRY)) { Text("Retry") }
                    TextButton(
                        onClick = {
                            session.leave()
                            navigator.back()
                        },
                        modifier = Modifier.testId(UiIds.RESULTS_MENU),
                    ) { Text("Menu") }
                }
            },
        )
    }
}

private fun stateScore(session: PlaySession): Long = session.state?.score?.toLong() ?: 0L

private val EnemyCool = Color(0xFF7EC8E3)
private val EnemyWarm = Color(0xFFF7C948)
private val EnemyHot = Color(0xFFE15C5C)
private val EnemyDefault = Color(0xFFB8B0B4)
private val BoosterFill = Color(0xFF5CE1A8)
private val DebuffFill = Color(0xFFE15C5C)

private fun enemyColor(variant: UByte): Color =
    when (variant.toInt()) {
        0 -> EnemyCool
        1 -> EnemyWarm
        2 -> EnemyHot
        else -> EnemyDefault
    }
