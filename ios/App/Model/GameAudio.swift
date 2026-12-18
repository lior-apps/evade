import AppKitShell
import AVFoundation
import Foundation

/// Simulators and UI-test runs never reach the speakers: they play through the Mac, which has no mute.
enum AudioMute {
    static let isOn: Bool = {
        #if targetEnvironment(simulator)
            true
        #else
            LaunchFlags.isUITest
        #endif
    }()
}

/// Soundtrack + SFX from the Expo asset set. Silent when music/sfx prefs are off or `AudioMute.isOn`.
@MainActor
final class GameAudio {
    private var music: AVAudioPlayer?
    private var gameOver: AVAudioPlayer?
    private var explosion: AVAudioPlayer?
    private var loaded = false

    func prepare() {
        guard !loaded, !AudioMute.isOn else { return }
        loaded = true
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
        music = player(named: "level-1", ext: "mp3", subdirectory: "soundtracks")
        music?.numberOfLoops = -1
        music?.volume = 0.45
        gameOver = player(named: "gameover", ext: "mp3")
        gameOver?.volume = 0.7
        explosion = player(named: "explosion", ext: "mp3")
        explosion?.volume = 0.8
    }

    func setMusic(enabled: Bool, soundtrack: String) {
        prepare()
        guard enabled, !AudioMute.isOn else {
            music?.stop()
            return
        }
        if music?.url?.lastPathComponent != "\(soundtrack).mp3" {
            music = player(named: soundtrack, ext: "mp3", subdirectory: "soundtracks")
            music?.numberOfLoops = -1
            music?.volume = 0.45
        }
        if music?.isPlaying != true { music?.play() }
    }

    func stopMusic() { music?.stop() }

    func playGameOver(sfx: Bool) {
        guard sfx else { return }
        prepare()
        gameOver?.currentTime = 0
        gameOver?.play()
    }

    func playExplosion(sfx: Bool) {
        guard sfx else { return }
        prepare()
        explosion?.currentTime = 0
        explosion?.play()
    }

    private func player(named: String, ext: String, subdirectory: String? = nil) -> AVAudioPlayer? {
        let url = Bundle.main.url(forResource: named, withExtension: ext, subdirectory: subdirectory)
            ?? Bundle.main.url(forResource: named, withExtension: ext)
        guard let url else { return nil }
        return try? AVAudioPlayer(contentsOf: url)
    }
}
