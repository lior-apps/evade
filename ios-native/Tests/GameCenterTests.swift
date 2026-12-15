@testable import Evade
import XCTest

@MainActor
final class GameCenterTests: XCTestCase {
    func testAuthenticatedScoreGoesToEvadeLeaderboardOnce() async {
        var submissions = 0
        await GameCenter.submit(42, authenticated: true) { score, leaderboard in
            submissions += 1
            XCTAssertEqual(score, 42)
            XCTAssertEqual(leaderboard, "com.liorpolak.evade.highscore")
        }
        XCTAssertEqual(submissions, 1)
    }

    func testUnauthenticatedScoreIsSkipped() async {
        await GameCenter.submit(42, authenticated: false) { _, _ in
            XCTFail("Signed-out players must not submit scores")
        }
    }

    func testSubmissionFailureReturnsSilently() async {
        var attempts = 0
        await GameCenter.submit(42, authenticated: true) { _, _ in
            attempts += 1
            throw URLError(.notConnectedToInternet)
        }
        XCTAssertEqual(attempts, 1)
    }
}
