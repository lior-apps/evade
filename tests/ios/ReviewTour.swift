import XCTest

final class ReviewTour: XCTestCase {
  private let app = XCUIApplication(bundleIdentifier: "com.liorpolak.evade")
  private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")

  private func capture(_ name: String) {
    let shot = XCTAttachment(screenshot: app.screenshot())
    shot.name = name
    shot.lifetime = .keepAlways
    add(shot)
  }

  private func privacyAndAlerts() {
    if app.buttons["tracking.continue"].exists {
      capture("tracking-explanation")
      app.buttons["tracking.continue"].tap()
      Thread.sleep(forTimeInterval: 2)
    }
    // The system rating sheet is a separate window, not an XCUIElementTypeAlert.
    if app.buttons["star"].firstMatch.exists && app.buttons["Not Now"].exists {
      app.buttons["Not Now"].tap()
    }
    for surface in [springboard, app] {
      let button = surface.alerts.buttons.matching(NSPredicate(format: "label IN %@", ["Ask App Not to Track", "Not Now", "Cancel", "Don't Allow"])).firstMatch
      if button.exists && button.isHittable { button.tap() }
      let cancel = surface.navigationBars.buttons["Cancel"].firstMatch
      if cancel.exists && cancel.isHittable { cancel.tap() }
    }
    // UMP is region-dependent. Restrict consent controls to a visible form.
    // shortcut: UMP preloads at (-1, -1), revisit if the SDK changes this layout.
    for form in app.webViews.allElementsBoundByIndex where form.exists && form.isHittable && form.frame.minX >= 0 && form.frame.minY >= 0 {
      let choice = form.buttons.matching(NSPredicate(format: "label IN %@", ["Reject all", "Reject All", "Do not consent", "Manage options", "Manage Options"])).firstMatch
      let explainer = form.staticTexts["Our app wants to stay free for you"]
      if !choice.exists && explainer.exists {
        let next = form.buttons["Continue"].firstMatch
        if next.exists && next.isHittable { next.tap(); return }
      }
      if choice.exists && choice.isHittable {
        let manage = choice.label.lowercased() == "manage options"
        choice.tap()
        if manage {
          for toggle in form.switches.allElementsBoundByIndex where toggle.value as? String == "1" {
            toggle.tap()
          }
          for label in ["Reject all", "Reject All", "Object to all", "Confirm choices", "Confirm Choices", "Save and exit"] {
            let button = form.buttons[label].firstMatch
            if button.exists && button.isHittable { button.tap() }
          }
        }
        return
      }
    }
  }

  private func tap(_ label: String, timeout: TimeInterval = 10) {
    if label != "tracking.continue" { privacyAndAlerts() }
    let button = app.buttons[label].firstMatch
    XCTAssertTrue(button.exists || button.waitForExistence(timeout: timeout), app.debugDescription)
    if label.hasPrefix("settings.") {
      for _ in 0..<6 {
        if button.isHittable { break }
        if button.frame.midY < app.frame.midY { app.swipeDown() } else { app.swipeUp() }
      }
    }
    button.tap()
    Thread.sleep(forTimeInterval: 0.45)
  }

  private func help(_ identifier: String) {
    let button = app.buttons[identifier].firstMatch
    for _ in 0..<8 {
      if button.exists && button.isHittable { break }
      app.swipeUp()
    }
    tap(identifier)
    capture(identifier)
    tap("Done")
  }

  func testAsInstalled() throws {
    continueAfterFailure = false
    var timings: [TimeInterval] = []
    for attempt in 1...5 {
      app.terminate()
      let start = Date()
      app.launch()
      let usable = app.buttons["tutorial.next"].exists || app.buttons["menu.play"].exists
      let elapsed = Date().timeIntervalSince(start)
      XCTAssertTrue(usable, app.debugDescription)
      let timing = XCTAttachment(string: "cold-start-\(attempt): \(elapsed) seconds")
      timing.lifetime = .keepAlways
      add(timing)
      capture("cold-start-\(attempt)")
      timings.append(elapsed)
    }
    try runTour(paymentWait: 0)
    for elapsed in timings { XCTAssertLessThan(elapsed, 3) }
  }

  func testReviewTour() throws { try runTour(paymentWait: 45) }

  private func runTour(paymentWait: TimeInterval) throws {
    continueAfterFailure = false
    addUIInterruptionMonitor(withDescription: "System privacy and account alerts") { alert in
      for label in ["Ask App Not to Track", "Not Now", "Cancel", "Don't Allow"] {
        if alert.buttons[label].exists { alert.buttons[label].tap(); return true }
      }
      return false
    }
    // No launch flags, StoreKit configuration or seeded app data. This is the shipping path.
    app.launch()
    capture("launched")
    for _ in 0..<3 { privacyAndAlerts(); Thread.sleep(forTimeInterval: 1) }
    let skip = app.buttons.matching(NSPredicate(format: "label ==[c] %@", "Skip")).firstMatch
    for step in 1...8 {
      if !skip.exists { break }
      capture("tutorial-\(step)")
      tap("tutorial.next")
    }
    tap("menu.instructions", timeout: 30)
    capture("instructions")
    for topic in ["goalText", "controlsText", "duration", "boostersText", "shield", "multiplier", "debuffsText", "enlarge", "tips"] {
      help("instructions.help.\(topic)")
    }
    Thread.sleep(forTimeInterval: 2)
    tap("Back")
    tap("menu.play", timeout: 30)
    let field = app.otherElements["play.screen"].firstMatch
    XCTAssertTrue(field.waitForExistence(timeout: 10))
    capture("play-at-rest")
    // A sustained drag keeps the finger down. Releasing ends a run in Evade.
    let start = field.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    let corner = field.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.85))
    start.press(forDuration: 0.05, thenDragTo: corner, withVelocity: XCUIGestureVelocity(rawValue: 180), thenHoldForDuration: 13)
    capture("dodging")
    let decline = app.buttons.matching(NSPredicate(format: "label ==[c] %@", "No Thanks")).firstMatch
    if decline.waitForExistence(timeout: 3) { decline.tap() }
    XCTAssertTrue(app.buttons["results.menu"].waitForExistence(timeout: 15), app.debugDescription)
    privacyAndAlerts()
    capture("game-over")
    Thread.sleep(forTimeInterval: 3)
    tap("results.menu")
    tap("menu.scores")
    capture("high-scores")
    tap("Online leaderboard")
    Thread.sleep(forTimeInterval: 3)
    let signedOut = app.alerts["Online leaderboard"]
    let dashboard = app.buttons.matching(NSPredicate(format: "label IN %@", ["Done", "Close"])).firstMatch
    let signIn = app.navigationBars.buttons["Cancel"].firstMatch
    // Game Center can present a remote view with no buttons in Evade's
    // accessibility tree. Keep a full-screen capture for visual verification.
    let board = app.buttons["Online leaderboard"]
    let captured = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    captured.name = "game-center"
    captured.lifetime = .keepAlways
    add(captured)
    if signedOut.exists {
      signedOut.buttons["OK"].tap()
    } else if signIn.exists {
      signIn.tap()
    } else if dashboard.exists {
      dashboard.tap()
    } else {
      XCTAssertFalse(board.isHittable, "Game Center did not cover local scores")
      // On iOS 27 the remote Back button sits over the local Back button.
      let back = app.buttons["Back"].firstMatch
      let point = app.coordinate(withNormalizedOffset: .zero).withOffset(
        CGVector(dx: back.frame.midX, dy: back.frame.midY))
      for _ in 0..<3 {
        if board.isHittable { break }
        point.tap()
        Thread.sleep(forTimeInterval: 1)
      }
    }
    if !app.buttons["menu.shop"].exists { tap("Back") }
    tap("menu.shop")
    capture("cosmetics")
    Thread.sleep(forTimeInterval: 3)
    let balance = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Diamonds:")).firstMatch
    XCTAssertTrue(balance.waitForExistence(timeout: 10))
    balance.tap()
    let buy = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Buy 100 diamonds for ")).firstMatch
    let hasPacks = buy.waitForExistence(timeout: 10)
    if hasPacks {
      for count in [100, 500, 1500] {
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Buy \(count) diamonds for ")).firstMatch.exists)
      }
      capture("three-store-prices")
      help("diamonds.help.purchases")
      Thread.sleep(forTimeInterval: 3)
      buy.tap()
      // StoreKit on Face ID devices hosts the payment card outside Evade.
      // The card has a close icon instead of a Cancel button on iOS 27.
      let dismiss = springboard.buttons.matching(NSPredicate(format: "label IN %@", ["Cancel", "Close"])).firstMatch
      let cancel = app.buttons["Cancel"].firstMatch
      Thread.sleep(forTimeInterval: 4)
      XCTAssertFalse(buy.isEnabled, "Checkout did not start")
      let payment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
      payment.name = "apple-payment"
      payment.lifetime = .keepAlways
      add(payment)
      Thread.sleep(forTimeInterval: paymentWait)
      if dismiss.exists && dismiss.isHittable {
        dismiss.tap()
      } else if cancel.exists && cancel.isHittable {
        cancel.tap()
      } else if !buy.isEnabled && !app.alerts.firstMatch.exists {
        // Upper-left X on the remote payment card on the review iPhone.
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.11, dy: 0.253)).tap()
      }
      Thread.sleep(forTimeInterval: 1)
      privacyAndAlerts()
      if app.buttons["OK"].exists { app.buttons["OK"].tap() }
    } else {
      capture("diamond-prices-unavailable")
      XCTAssertTrue(app.buttons["store.retry"].exists, app.debugDescription)
    }
    tap("Close diamonds")
    XCTAssertFalse(app.buttons["Close diamonds"].exists)
    tap("Back")
    tap("menu.settings")
    XCTAssertTrue(app.buttons["settings.paywall"].waitForExistence(timeout: 20))
    XCTAssertFalse(app.buttons["settings.account.google"].exists)
    XCTAssertFalse(app.buttons["settings.help.account"].exists)
    capture("settings")
    tap("settings.paywall", timeout: 20)
    let removeAds = app.buttons["paywall.purchase"]
    let hasRemoveAds = removeAds.waitForExistence(timeout: 10)
    if hasRemoveAds {
      XCTAssertNotNil(removeAds.label.rangeOfCharacter(from: .decimalDigits))
      XCTAssertTrue(app.staticTexts["paywall.benefit.noAds"].exists)
      XCTAssertTrue(app.staticTexts["paywall.benefit.oneTime"].exists)
      XCTAssertTrue(app.staticTexts["paywall.benefit.restores"].exists)
      XCTAssertTrue(app.staticTexts["paywall.legal"].exists)
      XCTAssertTrue(app.buttons["paywall.restore"].exists)
      XCTAssertFalse(app.buttons["plan.yearly"].exists)
      XCTAssertFalse(app.buttons["paywall.more"].exists)
      capture("remove-ads-price")
      help("paywall.help.ads")
      Thread.sleep(forTimeInterval: 3)
    } else {
      capture("remove-ads-price-unavailable")
      XCTAssertTrue(app.buttons["store.retry"].exists, app.debugDescription)
    }
    tap("paywall.close")
    XCTAssertFalse(app.buttons["paywall.close"].exists)
    tap("settings.restore")
    let restored = app.alerts["Restore Purchases"]
    for _ in 0..<15 {
      privacyAndAlerts()
      if restored.exists { break }
      Thread.sleep(forTimeInterval: 1)
    }
    XCTAssertTrue(restored.exists, app.debugDescription)
    capture("restore")
    restored.buttons["OK"].tap()
    app.swipeUp()
    app.swipeUp()
    capture("settings-about")
    tap("settings.about.feedback")
    capture("feedback-sheet")
    tap("feedback.close")
    app.swipeDown()
    tap("settings.tracking")
    capture("tracking-explanation")
    tap("tracking.continue")
    privacyAndAlerts()
    tap("settings.tutorial")
    for step in 1...4 {
      capture("tutorial-replay-\(step)")
      let topic = ["move", "dodge", "items", "diamonds"][step - 1]
      help("tutorial.help.\(topic)")
      tap("tutorial.next")
    }
    XCTAssertTrue(app.buttons["settings.back"].exists)
    capture("settings")
    Thread.sleep(forTimeInterval: 3)
    // Keep collecting unrelated evidence if the store is down, but fail the gate.
    XCTAssertTrue(hasPacks && hasRemoveAds, "Store prices missing. Packs: \(hasPacks), Remove Ads: \(hasRemoveAds)")
  }
}
