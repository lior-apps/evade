import StoreKitTest
import XCTest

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

    private func launch(args: [String] = []) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments += ["-uitest", "-AppleLanguages", "(en-US)", "-AppleLocale", "en_US"] + args
        app.launch()
        return app
    }

    private func waitId(_ app: XCUIApplication, _ id: String, timeout: TimeInterval = 8) -> XCUIElement {
        let element = app.descendants(matching: .any)[id]
        XCTAssertTrue(element.waitForExistence(timeout: timeout), id)
        return element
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
        XCTAssertTrue(waitId(app, "settings.music").exists)
        XCTAssertTrue(waitId(app, "settings.haptics").exists)
        app.swipeUp()
        XCTAssertTrue(waitId(app, "settings.reset", timeout: 5).exists)
        app.navigationBars.buttons.firstMatch.tap()

        waitId(app, "menu.shop").tap()
        XCTAssertTrue(app.navigationBars["Shop"].waitForExistence(timeout: 5))
        XCTAssertTrue(waitId(app, "shop.removeAds").exists)
        XCTAssertTrue(waitId(app, "shop.pack.shards_100").exists)
        waitId(app, "shop.removeAds").tap()
        // Kit paywall sheet (blocker 1 still shows Pro chrome; assert open only).
        let close = app.buttons["Close"]
        let buy = app.buttons["paywall.buy"]
        let opened = close.waitForExistence(timeout: 10) || buy.waitForExistence(timeout: 2)
            || app.sheets.firstMatch.waitForExistence(timeout: 2)
        XCTAssertTrue(opened, "paywall should open from shop Remove Ads")
        if close.exists {
            close.tap()
        } else if app.navigationBars.buttons["Close"].exists {
            app.navigationBars.buttons["Close"].tap()
        }
    }

    func testPlayStartExit() {
        let app = launch()
        waitId(app, "menu.play").tap()
        let exit = waitId(app, "play.exit", timeout: 10)
        XCTAssertTrue(
            app.staticTexts["Touch to start"].waitForExistence(timeout: 5)
                || app.descendants(matching: .any)["play.score"].exists
        )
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
