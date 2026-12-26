import AppKitAds
import AppKitShell
import AppKitUI
import Foundation
import Observation

/// Owns the arcade tick, the continue/game-over sheet and score recording for `PlayView`.
@MainActor
@Observable
final class PlaySession {
    /// What the one sheet over the run shows. Continue turns into game over inside the same presentation: two
    /// sheets on one view raced (the second could not present while the first was still leaving).
    enum Sheet {
        case continueRun
        case gameOver
    }

    var arcade: Arcade?
    var state: GameState?
    private(set) var trail: [Position] = []
    var touching = false
    var sheet: Sheet?
    /// Menu was tapped on game over: `PlayView` leaves once the sheet has finished going away.
    private(set) var leavesAfterSheet = false
    var continueUsed = false
    var continueSecondsLeft = 5
    var diamondsEarned: Int64 = 0
    var size: CGSize = .zero

    private var lastTick: Date?
    /// The run ended; the monetization machine hears about it once the game-over sheet is gone, so its paywall,
    /// interstitial or rating prompt never presents over (or under) the sheet.
    private var sessionEndPending = false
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

    var showContinue: Bool { sheet == .continueRun }
    var showGameOver: Bool { sheet == .gameOver }

    func bootstrap() {
        audio.prepare()
        continueUsed = false
        sheet = nil
        leavesAfterSheet = false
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
            // Redraw at once: before the first touch no tick runs, and the player stayed at the old window's centre.
            state = arcade?.state()
        }
    }

    func tick(_ date: Date) {
        guard let arcade, touching, sheet == nil else {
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
        if earned {
            sheet = nil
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
        sheet = nil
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

    /// Game over → Menu: close the sheet first; `PlayView` pops in the sheet's `onDismiss`. Popping while the sheet
    /// was still up left it hanging over the menu for most of a second.
    func goToMenu() {
        leave(natural: false)
        leavesAfterSheet = true
        sheet = nil
    }

    /// The sheet finished going away (Retry, Menu or a continued run).
    func sheetDismissed() {
        guard sessionEndPending else { return }
        sessionEndPending = false
        endSession()
    }

    func leave(natural: Bool) {
        cancelContinueCountdown()
        audio.stopMusic()
        arcade?.stop()
        if natural { endSession() }
    }

    private func handleDeath() {
        guard sheet == nil else { return }
        audio.playExplosion(sfx: model.sfxEnabled)
        if model.hapticsEnabled { Haptics.reject(true) }
        if !continueUsed, ads.rewardedAvailable {
            sheet = .continueRun
        } else {
            finishGame()
        }
    }

    private func finishGame() {
        audio.playGameOver(sfx: model.sfxEnabled)
        audio.stopMusic()
        recordScore()
        sessionEndPending = true
        sheet = .gameOver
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
