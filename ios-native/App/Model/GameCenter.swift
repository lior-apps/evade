import GameKit
import Observation

@MainActor
@Observable
final class GameCenter {
    static let shared = GameCenter()
    private static let leaderboardID = "com.liorpolak.evade.highscore"
    private(set) var isAuthenticated = false

    func authenticate() {
        // Leave sign-in UI to the system outside the game.
        GKLocalPlayer.local.authenticateHandler = { _, _ in
            Task { @MainActor in
                self.isAuthenticated = GKLocalPlayer.local.isAuthenticated
            }
        }
    }

    func showLeaderboard() {
        guard isAuthenticated, GKLocalPlayer.local.isAuthenticated else { return }
        GKAccessPoint.shared.trigger(
            leaderboardID: Self.leaderboardID,
            playerScope: .global,
            timeScope: .allTime,
            handler: nil
        )
    }

    func submit(_ score: Int64) async {
        await Self.submit(score, authenticated: isAuthenticated && GKLocalPlayer.local.isAuthenticated) { value, id in
            try await GKLeaderboard.submitScore(value, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [id])
        }
    }

    static func submit(_ score: Int64, authenticated: Bool, report: (Int, String) async throws -> Void) async {
        guard authenticated else { return }
        try? await report(Int(score), leaderboardID)
    }
}
