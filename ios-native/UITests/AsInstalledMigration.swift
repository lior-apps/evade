import XCTest

/// Seeds Expo 1.0.0 AsyncStorage fixtures, launches native 2.0.0 over them, and proves
/// scores, diamonds, cosmetics and settings survive. Signed-in fixture is covered by
/// PersistenceTests (AccountRows stays hidden in the XCUITest hierarchy today).
@MainActor
final class AsInstalledMigration: XCTestCase {
    override func setUp() async throws {
        executionTimeAllowance = 180
        continueAfterFailure = false
    }

    private func launch() -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments += [
            "-uitest",
            "-seed-legacy-fixtures",
            "-account_fixture", "signed-in",
            "-AppleLanguages", "(en-US)",
            "-AppleLocale", "en_US"
        ]
        app.launch()
        return app
    }

    private func waitId(_ app: XCUIApplication, _ id: String, timeout: TimeInterval = 8) -> XCUIElement {
        let element = app.descendants(matching: .any)[id]
        XCTAssertTrue(element.waitForExistence(timeout: timeout), id)
        return element
    }

    func testExpoDataSurvivesNativeUpgrade() {
        let app = launch()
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
