package com.liorpolak.evade

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.liorpolak.appkit.AppShell
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import uniffi.evade_core.Arcade
import uniffi.evade_core.GameState
import uniffi.evade_core.Handedness
import java.time.Instant

/** Owns the arcade tick, continue/game-over flags and score recording for PlayScreen. */
class PlaySession(
    private val context: Context,
    private val model: AppModel,
    private val shell: AppShell,
    private val scope: CoroutineScope,
) {
    private companion object {
        const val TRAIL_LIMIT = 14
        const val MAX_DELTA_MS = 50.0
        const val DEFAULT_DELTA_MS = 16.0
        const val CONTINUE_SECONDS = 5
        const val DEFAULT_WIDTH = 390.0
        const val DEFAULT_HEIGHT = 844.0
        const val SECOND_MS = 1000L
    }

    val trail = ArrayDeque<uniffi.evade_core.Position>()
    var arcade: Arcade? = null
    var state: GameState? by mutableStateOf(null)
    var touching by mutableStateOf(false)
    var showContinue by mutableStateOf(false)
    var showGameOver by mutableStateOf(false)
    var continueUsed by mutableStateOf(false)
    val continuation = ContinueOffer()
    var diamondsEarned by mutableLongStateOf(0L)
    var fieldWidth by mutableDoubleStateOf(0.0)
    var fieldHeight by mutableDoubleStateOf(0.0)

    private var lastTickMs: Long? = null
    private val audio = GameAudio(context, shell.options.uiTest)

    private val handedness: Handedness
        get() = if (model.handedness == "left") Handedness.LEFT else Handedness.RIGHT

    fun bootstrap() {
        audio.prepare()
        continueUsed = false
        showContinue = false
        showGameOver = false
        diamondsEarned = 0L
    }

    fun ensureArcade(
        width: Double,
        height: Double,
    ) {
        if (width <= 0.0 || height <= 0.0) return
        fieldWidth = width
        fieldHeight = height
        val existing = arcade
        if (existing == null) {
            val created = Arcade(width, height, handedness)
            created.start(nowMs())
            arcade = created
            state = created.state()
        } else {
            existing.resize(width, height)
        }
    }

    fun tick(now: Long) {
        val arcade = arcade
        val paused = !touching || showContinue || showGameOver
        if (arcade == null || paused) {
            lastTickMs = now
            return
        }
        val delta =
            lastTickMs?.let { prev ->
                (now - prev).toDouble().coerceIn(0.0, MAX_DELTA_MS)
            } ?: DEFAULT_DELTA_MS
        lastTickMs = now
        val next = arcade.tick(now.toDouble(), delta)
        val wasOver = state?.isGameOver == true
        if (model.data.commerce.equipped.playerTrail != "none") {
            trail.addLast(next.playerPosition)
            if (trail.size > TRAIL_LIMIT) trail.removeFirst()
        }
        state = next
        if (next.isGameOver && !wasOver) handleDeath()
    }

    fun touchMoved(
        x: Double,
        y: Double,
    ) {
        val arcade = arcade ?: return
        if (!touching) {
            trail.clear()
            touching = true
            arcade.setPlayerPosition(x, y)
            arcade.resume(nowMs())
            audio.setMusic(model.musicEnabled, model.soundtrack)
        } else {
            arcade.setPlayerPosition(x, y)
        }
    }

    fun touchEnded() {
        if (!touching) return
        touching = false
        arcade?.fingerLift()
        handleDeath()
    }

    inner class ContinueOffer {
        var secondsLeft by mutableIntStateOf(CONTINUE_SECONDS)
            private set
        private var continueJob: Job? = null

        fun watchAd() {
            cancelCountdown()
            scope.launch {
                val earned = shell.ads.watchForOneTimeUse("continue")
                showContinue = false
                if (earned) {
                    continueUsed = true
                    arcade?.continueRun(nowMs())
                    state = arcade?.state()
                    touching = false
                } else {
                    finishGame()
                }
            }
        }

        fun giveUp() {
            cancelCountdown()
            showContinue = false
            finishGame()
        }

        fun startCountdown() {
            cancelCountdown()
            secondsLeft = CONTINUE_SECONDS
            continueJob =
                scope.launch {
                    repeat(CONTINUE_SECONDS) {
                        delay(SECOND_MS)
                        secondsLeft -= 1
                        if (secondsLeft <= 0) {
                            giveUp()
                            return@launch
                        }
                    }
                }
        }

        fun cancelCountdown() {
            continueJob?.cancel()
            continueJob = null
        }
    }

    fun retry() {
        trail.clear()
        showGameOver = false
        continueUsed = false
        touching = false
        lastTickMs = null
        diamondsEarned = 0L
        val width = fieldWidth.takeIf { it > 0 } ?: DEFAULT_WIDTH
        val height = fieldHeight.takeIf { it > 0 } ?: DEFAULT_HEIGHT
        val created = Arcade(width, height, handedness)
        created.start(nowMs())
        arcade = created
        state = created.state()
    }

    fun leave() {
        continuation.cancelCountdown()
        audio.stopMusic()
        arcade?.stop()
        audio.release()
    }

    private fun handleDeath() {
        audio.playExplosion(model.sfxEnabled)
        if (model.hapticsEnabled) context.vibrateOnDeath()
        if (!continueUsed && shell.ads.rewardedAvailable) {
            showContinue = true
        } else {
            finishGame()
        }
    }

    private fun finishGame() {
        audio.playGameOver(model.sfxEnabled)
        audio.stopMusic()
        recordScore()
        shell.finished("run")
        showGameOver = true
    }

    private fun recordScore() {
        val score = state?.score?.toLong() ?: 0L
        if (score <= 0L) {
            diamondsEarned = 0L
            return
        }
        val date = Instant.now().toString()
        diamondsEarned = model.grantScoreShards(score, "tx:score:$date:$score", date)
    }
}

private const val VIBRATE_MS = 40L

private fun Context.vibrateOnDeath() {
    val vibrator =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            getSystemService(VibratorManager::class.java)?.defaultVibrator
        } else {
            getSystemService(Vibrator::class.java)
        }
    vibrator?.vibrate(VibrationEffect.createOneShot(VIBRATE_MS, VibrationEffect.DEFAULT_AMPLITUDE))
}

private fun nowMs(): Double = System.currentTimeMillis().toDouble()
