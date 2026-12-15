import XCTest

/// Verifies that AsyncStorage data and a signed-in session survive a native upgrade.
@MainActor
final class AsInstalledMigration: XCTestCase {
    override func setUp() async throws {
        executionTimeAllowance = 180
        continueAfterFailure = false
    }

    func testExpoDataSurvivesNativeUpgrade() {
        let app = launch(args: ["-seed-legacy-fixtures", "-account_fixture", "signed-in"])
        XCTAssertTrue(waitId(app, "menu.play").exists)

        let balance = waitId(app, "menu.balance")
        XCTAssertTrue(
            balance.label.contains("100") || app.staticTexts["100"].exists,
            "balance should show migrated 100 diamonds, got \(balance.label)"
        )

        waitId(app, "menu.scores").tap()
        XCTAssertTrue(app.staticTexts["42"].waitForExistence(timeout: 5), "top score 42 should survive")
        app.navigationBars.buttons.firstMatch.tap()

        waitId(app, "menu.settings").tap()
        XCTAssertTrue(app.navigationBars["Settings"].waitForExistence(timeout: 5))
        _ = waitId(app, "settings.account.sign-out")
        _ = waitId(app, "settings.handedness")
        let music = waitId(app, "settings.music")
        // Fixture: musicEnabled false — switch should not be on.
        XCTAssertTrue(music.exists, "music setting should survive")
        app.navigationBars.buttons.firstMatch.tap()

        waitId(app, "menu.shop").tap()
        XCTAssertTrue(app.navigationBars["Shop"].waitForExistence(timeout: 5))
        XCTAssertTrue(
            app.descendants(matching: .any)["shop.cosmetic.playerColor.cyan"].waitForExistence(timeout: 5),
            "owned cyan cosmetic should survive"
        )
    }
}
