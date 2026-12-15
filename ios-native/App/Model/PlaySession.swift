import AppKitAds
import AppKitShell
import AppKitUI
import Foundation
import Observation

/// Owns the arcade tick, continue/game-over flags and score recording for `PlayView`.
@MainActor
@Observable
final class PlaySession {
    var arcade: Arcade?
    var state: GameState?
    private(set) var trail: [Position] = []
    var touching = false
    var showContinue = false
    var showGameOver = false
    var continueUsed = false
    var continueSecondsLeft = 5
    var diamondsEarned: Int64 = 0
    var size: CGSize = .zero

    private var lastTick: Date?
    private var continueTask: Task<Void, Never>?
    private let audio = GameAudio()
    private let model: AppModel
    private let monetization: Monetization
    private let purchases: Purchases
    private let ads: Ads

    init(model: AppModel, monetization: Monetization, purchases: Purchases, ads: Ads) {
        self.model = model
        self.monetization = monetization
        self.purchases = purchases
        self.ads = ads
    }

    private var handedness: Handedness {
        model.handedness == "left" ? .left : .right
    }

    func bootstrap() {
        audio.prepare()
        continueUsed = false
        showContinue = false
        showGameOver = false
        diamondsEarned = 0
    }

    func ensureArcade(size: CGSize, now: Date) {
        guard size.width > 0, size.height > 0 else { return }
        self.size = size
        if arcade == nil {
            arcade = Arcade(width: size.width, height: size.height, handedness: handedness)
            arcade?.start(nowMs: Self.nowMs(now))
            state = arcade?.state()
        } else {
            arcade?.resize(width: size.width, height: size.height)
        }
    }

    func tick(_ date: Date) {
        guard let arcade, touching, !showContinue, !showGameOver else {
            lastTick = date
            return
        }
        let delta: Double = if let lastTick {
            min(max(date.timeIntervalSince(lastTick) * 1000, 0), 50)
        } else {
            16
        }
        lastTick = date
        let next = arcade.tick(nowMs: Self.nowMs(date), deltaMs: delta)
        let wasOver = state?.isGameOver == true
        if model.data.commerce.equipped.playerTrail != "none" {
            trail.append(next.playerPosition)
            if trail.count > 14 { trail.removeFirst() }
        }
        state = next
        if next.isGameOver, !wasOver { handleDeath() }
    }

    func touchMoved(to point: CGPoint) {
        guard let arcade else { return }
        if !touching {
            trail.removeAll(keepingCapacity: true)
            touching = true
            arcade.setPlayerPosition(x: point.x, y: point.y)
            arcade.resume(nowMs: Self.nowMs())
            audio.setMusic(enabled: model.musicEnabled, soundtrack: model.soundtrack)
        } else {
            arcade.setPlayerPosition(x: point.x, y: point.y)
        }
    }

    func touchEnded() {
        guard touching else { return }
        touching = false
        arcade?.fingerLift()
        handleDeath()
    }

    func watchContinue() async {
        cancelContinueCountdown()
        let earned = await ads.watchForOneTimeUse("continue")
        showContinue = false
        if earned {
            continueUsed = true
            arcade?.continueRun(nowMs: Self.nowMs())
            state = arcade?.state()
            touching = false
        } else {
            finishGame()
        }
    }

    func giveUp() {
        cancelContinueCountdown()
        showContinue = false
        finishGame()
    }

    func startContinueCountdown() {
        cancelContinueCountdown()
        continueSecondsLeft = 5
        continueTask = Task { [weak self] in
            for _ in 0 ..< 5 {
                try? await Task.sleep(for: .seconds(1))
                guard !Task.isCancelled, let self else { return }
                continueSecondsLeft -= 1
                if continueSecondsLeft <= 0 {
                    giveUp()
                    return
                }
            }
        }
    }

    func cancelContinueCountdown() {
        continueTask?.cancel()
        continueTask = nil
    }

    func retry() {
        trail.removeAll(keepingCapacity: true)
        showGameOver = false
        continueUsed = false
        touching = false
        lastTick = nil
        diamondsEarned = 0
        let width = size.width > 0 ? size.width : 390
        let height = size.height > 0 ? size.height : 844
        arcade = Arcade(width: width, height: height, handedness: handedness)
        arcade?.start(nowMs: Self.nowMs())
        state = arcade?.state()
    }

    func leave(natural: Bool) {
        cancelContinueCountdown()
        audio.stopMusic()
        arcade?.stop()
        if natural { endSession() }
    }

    private func handleDeath() {
        guard !showGameOver, !showContinue else { return }
        audio.playExplosion(sfx: model.sfxEnabled)
        if model.hapticsEnabled { Haptics.reject(true) }
        if !continueUsed, ads.rewardedAvailable {
            showContinue = true
        } else {
            finishGame()
        }
    }

    private func finishGame() {
        audio.playGameOver(sfx: model.sfxEnabled)
        audio.stopMusic()
        recordScore()
        endSession()
        showGameOver = true
    }

    private func endSession() {
        let interrupted = monetization.finished("run")
        if !interrupted {
            ads.naturalBreak()
            Task { await ads.requestAfterAction(adsRemoved: purchases.adsRemoved) }
        }
    }

    private func recordScore() {
        let score = Int64(state?.score ?? 0)
        Task { await GameCenter.shared.submit(score) }
        guard score > 0 else {
            diamondsEarned = 0
            return
        }
        let date = ISO8601DateFormatter().string(from: Date())
        let tx = "tx:score:\(date):\(score)"
        diamondsEarned = model.grantScoreShards(score: score, txId: tx, dateISO: date)
    }

    private static func nowMs(_ date: Date = Date()) -> Double {
        date.timeIntervalSince1970 * 1000
    }
}
