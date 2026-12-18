package com.liorpolak.evade

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Build

/** Emulators share the Mac speakers: keep them silent. UI tests pass `uiTest` to [GameAudio]. */
object AudioMute {
    val isOn: Boolean =
        Build.FINGERPRINT.startsWith("generic") ||
            Build.FINGERPRINT.contains("emulator") ||
            Build.HARDWARE in setOf("goldfish", "ranchu") ||
            Build.PRODUCT.contains("sdk")
}

/** Soundtrack + SFX from assets. Silent when music/sfx prefs are off, under uitest or [AudioMute]. */
class GameAudio(
    private val context: Context,
    uiTest: Boolean,
) {
    private companion object {
        const val MUSIC_VOLUME = 0.45f
    }

    private val muted = uiTest || AudioMute.isOn

    private var music: MediaPlayer? = null
    private var gameOver: MediaPlayer? = null
    private var explosion: MediaPlayer? = null
    private var loaded = false
    private var currentTrack: String? = null

    fun prepare() {
        if (loaded || muted) return
        loaded = true
        gameOver = player("audio/gameover.mp3")
        explosion = player("audio/explosion.mp3")
    }

    fun setMusic(
        enabled: Boolean,
        soundtrack: String,
    ) {
        prepare()
        if (!enabled || muted) {
            music?.pause()
            return
        }
        if (currentTrack != soundtrack) {
            music?.release()
            music =
                player("audio/soundtracks/$soundtrack.mp3")?.also {
                    it.isLooping = true
                    it.setVolume(MUSIC_VOLUME, MUSIC_VOLUME)
                }
            currentTrack = soundtrack
        }
        music?.takeIf { !it.isPlaying }?.start()
    }

    fun stopMusic() {
        music?.pause()
    }

    fun playGameOver(sfx: Boolean) {
        if (!sfx) return
        prepare()
        gameOver?.let {
            it.seekTo(0)
            it.start()
        }
    }

    fun playExplosion(sfx: Boolean) {
        if (!sfx) return
        prepare()
        explosion?.let {
            it.seekTo(0)
            it.start()
        }
    }

    fun release() {
        music?.release()
        gameOver?.release()
        explosion?.release()
        music = null
        gameOver = null
        explosion = null
        loaded = false
    }

    private fun player(path: String): MediaPlayer? =
        try {
            MediaPlayer().apply {
                setAudioAttributes(
                    AudioAttributes
                        .Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build(),
                )
                context.assets.openFd(path).use { fd ->
                    setDataSource(fd.fileDescriptor, fd.startOffset, fd.length)
                }
                prepare()
            }
        } catch (_: Exception) {
            null
        }
}
