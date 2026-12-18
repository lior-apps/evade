import StoreKitTest
import XCTest

@MainActor
func launch(args: [String] = []) -> XCUIApplication {
    let app = XCUIApplication()
    app.launchArguments += ["-uitest", "-AppleLanguages", "(en-US)", "-AppleLocale", "en_US"] + args
    app.launch()
    return app
}

@MainActor
func waitId(_ app: XCUIApplication, _ id: String, timeout: TimeInterval = 8) -> XCUIElement {
    let element = app.descendants(matching: .any)[id]
    XCTAssertTrue(element.waitForExistence(timeout: timeout), id)
    return element
}

/// Menu, settings, shop, play, continue/game over and paywall flows using core UiId accessibility ids.
@MainActor
final class EvadeUITests: XCTestCase {
    override func setUp() async throws {
        executionTimeAllowance = 180
        continueAfterFailure = false
        let session = try SKTestSession(configurationFileNamed: "Evade")
        session.resetToDefaultState()
        session.clearTransactions()
    }

    func testAccountProvidersAndSignOut() {
        let app = launch()
        waitId(app, "menu.settings").tap()
        for provider in ["apple", "google"] {
            waitId(app, "settings.account.\(provider)").tap()
            let signOut = waitId(app, "settings.account.sign-out")
            XCTAssertEqual(app.buttons["settings.account.link-google"].exists, provider == "apple")
            signOut.tap()
            XCTAssertTrue(waitId(app, "settings.account.google").isEnabled)
        }
    }

    func testMenuSettingsShopPaywall() {
        let app = launch()
        XCTAssertTrue(waitId(app, "menu.play").exists)
        XCTAssertTrue(app.descendants(matching: .any)["menu.balance"].exists)
        XCTAssertTrue(app.descendants(matching: .any)["menu.shop"].exists)
        XCTAssertTrue(app.descendants(matching: .any)["menu.scores"].exists)
        XCTAssertTrue(app.descendants(matching: .any)["menu.instructions"].exists)
        XCTAssertTrue(app.descendants(matching: .any)["menu.settings"].exists)

        waitId(app, "menu.settings").tap()
        XCTAssertTrue(app.navigationBars["Settings"].waitForExistence(timeout: 5))
        XCTAssertTrue(
            app.staticTexts["Remove ads"].waitForExistence(timeout: 5)
                || app.buttons["Remove ads"].waitForExistence(timeout: 2)
                || waitId(app, "settings.unlock", timeout: 5).exists
        )
        XCTAssertTrue(waitId(app, "settings.music").exists)
        XCTAssertTrue(waitId(app, "settings.haptics").exists)
        XCTAssertTrue(waitId(app, "settings.account.apple").isEnabled)
        XCTAssertTrue(waitId(app, "settings.account.google").isEnabled)
        app.swipeUp()
        app.swipeUp()
        XCTAssertTrue(waitId(app, "settings.reset", timeout: 5).exists)
        app.navigationBars.buttons.firstMatch.tap()

        waitId(app, "menu.shop").tap()
        XCTAssertTrue(app.navigationBars["Shop"].waitForExistence(timeout: 5))
        XCTAssertTrue(waitId(app, "shop.removeAds").exists)
        XCTAssertTrue(waitId(app, "shop.pack.shards_100").exists)
        waitId(app, "shop.removeAds").tap()
        // Kit Remove-Ads-only sheet: title/price/Buy/Restore (no Pro chrome).
        let close = app.buttons["Close"]
        let buy = app.buttons["paywall.buy"]
        let title = app.staticTexts["Remove ads"]
        let opened = title.waitForExistence(timeout: 10)
            || close.waitForExistence(timeout: 2)
            || buy.waitForExistence(timeout: 2)
            || app.sheets.firstMatch.waitForExistence(timeout: 2)
        XCTAssertTrue(opened, "Remove Ads paywall should open from shop")
        if close.exists {
            close.tap()
        } else if app.navigationBars.buttons["Close"].exists {
            app.navigationBars.buttons["Close"].tap()
        }
    }

    func testHighScoresHidesLeaderboardWhenUnauthenticated() {
        let app = launch()
        waitId(app, "menu.scores").tap()
        XCTAssertTrue(app.navigationBars["High scores"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.descendants(matching: .any)["scores.leaderboard"].exists)
    }

    func testPlayStartExit() {
        let app = launch()
        waitId(app, "menu.play").tap()
        let exit = waitId(app, "play.exit", timeout: 10)
        XCTAssertTrue(
            app.staticTexts["Hold and drag to play"].waitForExistence(timeout: 5)
                || app.descendants(matching: .any)["play.score"].exists
        )
        // A fresh install can still be settling the field when the label appears; tapping then misses the button.
        wait(for: [expectation(for: NSPredicate(format: "isHittable == true"), evaluatedWith: exit)], timeout: 5)
        exit.tap()
        XCTAssertTrue(waitId(app, "menu.play", timeout: 8).exists)
    }

    func testPlayContinueOrGameOver() {
        let app = launch()
        waitId(app, "menu.play").tap()
        XCTAssertTrue(waitId(app, "play.exit", timeout: 10).exists)

        // Lift immediately after a short drag so the run ends without needing ads when rewarded is off.
        let field = app.windows.firstMatch
        let start = field.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.55))
        let end = field.coordinate(withNormalizedOffset: CGVector(dx: 0.55, dy: 0.5))
        start.press(forDuration: 0.2, thenDragTo: end)

        let continueBtn = app.descendants(matching: .any)["play.continue"]
        let giveUp = app.descendants(matching: .any)["play.giveUp"]
        let retry = app.descendants(matching: .any)["play.retry"]
        let menu = app.descendants(matching: .any)["play.menu"]

        let sawContinue = continueBtn.waitForExistence(timeout: 6)
        let sawGameOver = retry.waitForExistence(timeout: sawContinue ? 1 : 6)
        XCTAssertTrue(sawContinue || sawGameOver, "expected continue or game over after lift")

        if sawContinue {
            XCTAssertTrue(giveUp.exists)
            giveUp.tap()
            XCTAssertTrue(retry.waitForExistence(timeout: 6))
        }
        XCTAssertTrue(menu.waitForExistence(timeout: 6))
        menu.tap()
        XCTAssertTrue(waitId(app, "menu.play", timeout: 8).exists)
    }
}
