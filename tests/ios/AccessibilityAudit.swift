import XCTest

@available(iOS 17.0, *)
final class AccessibilityAudit: XCTestCase {
  func testMainScreensPassAccessibilityAudit() throws {
    continueAfterFailure = true
    let app = XCUIApplication(bundleIdentifier: "com.liorpolak.evade")
    app.launchArguments = ["-uitest", "YES", "-rc.rating_prompt_after_tasks", "0"]
    app.launch()

    let skip = app.buttons.matching(NSPredicate(format: "label ==[c] %@", "Skip")).firstMatch
    if skip.waitForExistence(timeout: 8) { skip.tap() }

    XCTAssertTrue(app.buttons["menu.play"].waitForExistence(timeout: 15), app.debugDescription)
    try app.performAccessibilityAudit()

    app.buttons["menu.settings"].tap()
    XCTAssertTrue(app.buttons["settings.back"].waitForExistence(timeout: 10))
    try app.performAccessibilityAudit()

    if app.buttons["settings.paywall"].waitForExistence(timeout: 5) {
      app.buttons["settings.paywall"].tap()
      _ = app.buttons["paywall.close"].waitForExistence(timeout: 5)
      try app.performAccessibilityAudit()
      if app.buttons["paywall.close"].exists { app.buttons["paywall.close"].tap() }
    }

    app.buttons["settings.back"].tap()
    for id in ["menu.scores", "menu.instructions", "menu.shop"] {
      XCTAssertTrue(app.buttons[id].waitForExistence(timeout: 5), id)
      app.buttons[id].tap()
      try app.performAccessibilityAudit()
      let back = app.buttons["settings.back"].exists ? app.buttons["settings.back"] : app.buttons["Back"]
      if back.waitForExistence(timeout: 5) { back.tap() }
    }
  }
}
