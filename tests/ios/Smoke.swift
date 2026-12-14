import XCTest
import StoreKitTest

final class Smoke: XCTestCase {
  func testAppearance() throws {
    continueAfterFailure = false
    let session = try SKTestSession(configurationFileNamed: "Evade")
    session.resetToDefaultState()
    defer { session.resetToDefaultState() }
    session.clearTransactions()
    let app = XCUIApplication(bundleIdentifier: "com.liorpolak.evade")
    app.launchArguments = ["-uitest", "YES", "-rc.rating_prompt_after_tasks", "0"]
    app.launch()

    func button(_ id: String) -> XCUIElement {
      let element = app.buttons[id]
      XCTAssertTrue(element.waitForExistence(timeout: 15), id)
      return element
    }
    func select(_ mode: String) {
      let choice = button("settings.appearance.\(mode)")
      choice.tap()
      XCTAssertTrue(choice.isSelected)
    }

    for mode in ["light", "dark"] {
      func capture(_ screen: String) {
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.name = "\(mode)-\(screen)"
        shot.lifetime = .keepAlways
        add(shot)
      }
      button("menu.settings").tap()
      select("system")
      select(mode)
      app.terminate()
      app.launch()
      button("menu.settings").tap()
      XCTAssertTrue(button("settings.appearance.\(mode)").isSelected)
      capture("settings")
      button("settings.paywall").tap()
      XCTAssertTrue(button("paywall.purchase").isHittable)
      capture("paywall")
      button("paywall.close").tap()
      let tutorial = button("settings.tutorial")
      if !tutorial.isHittable { app.swipeUp() }
      tutorial.tap()
      let skip = button("tutorial.skip")
      capture("tutorial")
      skip.tap()
      button("settings.back").tap()
      let play = button("menu.play")
      capture("menu")
      play.tap()
      let field = app.otherElements["play.screen"].firstMatch
      XCTAssertTrue(field.waitForExistence(timeout: 10))
      capture("play")
      let start = field.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
      start.press(forDuration: 0.2, thenDragTo: start.withOffset(CGVector(dx: 20, dy: 0)))
      let menu = button("results.menu")
      capture("results")
      menu.tap()
      for screen in ["scores", "instructions", "shop"] {
        button("menu.\(screen)").tap()
        let back = button("Back")
        capture(screen)
        back.tap()
      }
      button("diamonds.open").tap()
      let close = button("Close diamonds")
      capture("diamonds")
      close.tap()
    }
  }

  func testRunAndPaywallVariantB() throws {
    continueAfterFailure = false
    let session = try SKTestSession(configurationFileNamed: "Evade")
    session.resetToDefaultState()
    defer { session.resetToDefaultState() }
    session.disableDialogs = true
    session.clearTransactions()
    let app = XCUIApplication(bundleIdentifier: "com.liorpolak.evade")
    app.launchArguments = ["-uitest", "YES", "-rc.paywall_variant", "b", "-rc.rating_prompt_after_tasks", "0"]
    app.launch()
    let skip = app.buttons.matching(NSPredicate(format: "label ==[c] %@", "Skip")).firstMatch
    if skip.waitForExistence(timeout: 10) { skip.tap() }
    XCTAssertTrue(app.buttons["menu.play"].waitForExistence(timeout: 15), app.debugDescription)
    app.buttons["menu.play"].tap()
    let center = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    center.press(forDuration: 0.2, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.55, dy: 0.5)))
    XCTAssertTrue(app.buttons["results.share"].waitForExistence(timeout: 8), app.debugDescription)
    let result = XCTAttachment(screenshot: app.screenshot()); result.name = "finished-run"; result.lifetime = .keepAlways; add(result)
    app.buttons["results.menu"].tap()
    XCTAssertTrue(app.buttons["menu.settings"].waitForExistence(timeout: 5))
    app.buttons["menu.settings"].tap()
    let remove = app.buttons["settings.paywall"]
    XCTAssertTrue(remove.waitForExistence(timeout: 10), app.debugDescription)
    remove.tap()
    XCTAssertTrue(app.buttons["Close"].waitForExistence(timeout: 5), app.debugDescription)
    XCTAssertTrue(app.staticTexts["paywall.title"].exists)
    XCTAssertTrue(app.staticTexts["paywall.benefit.noAds"].exists)
    XCTAssertTrue(app.staticTexts["paywall.benefit.oneTime"].exists)
    XCTAssertTrue(app.staticTexts["paywall.benefit.restores"].exists)
    XCTAssertTrue(app.buttons["paywall.purchase"].waitForExistence(timeout: 10))
    XCTAssertTrue(app.staticTexts["paywall.legal"].exists)
    XCTAssertTrue(app.buttons["paywall.restore"].exists)
    XCTAssertFalse(app.buttons["plan.yearly"].exists)
    XCTAssertFalse(app.buttons["paywall.more"].exists)
    let b = XCTAttachment(screenshot: app.screenshot()); b.name = "paywall-variant-b"; b.lifetime = .keepAlways; add(b)
    app.buttons["Close"].tap()
  }
  @available(iOS 17.0, *)
  @MainActor
  func testRemoveAdsPurchaseStatesAndSale() async throws {
    continueAfterFailure = false
    let session = try SKTestSession(configurationFileNamed: "Evade")
    session.resetToDefaultState()
    defer { session.resetToDefaultState() }
    session.disableDialogs = true
    session.clearTransactions()
    let app = XCUIApplication(bundleIdentifier: "com.liorpolak.evade")
    app.launchArguments = ["-uitest", "YES", "-rc.sale_label", "Winter sale", "-rc.sale_percent", "33", "-rc.sale_ends", "2027-01-31", "-rc.sale_product", "removeads"]
    app.launch()
    XCTAssertTrue(app.buttons["menu.settings"].waitForExistence(timeout: 20))
    app.buttons["menu.settings"].tap()
    let entry = app.buttons["settings.paywall"]
    for _ in 0..<5 {
      if entry.exists && entry.isHittable { break }
      app.swipeUp()
    }
    XCTAssertTrue(entry.waitForExistence(timeout: 30))
    entry.tap()
    let buy = app.buttons["paywall.purchase"]
    XCTAssertTrue(buy.waitForExistence(timeout: 10))
    XCTAssertTrue(buy.isHittable)
    XCTAssertLessThanOrEqual(buy.frame.maxY, app.frame.maxY - 16, "The entire purchase button must fit at rest")
    XCTAssertGreaterThanOrEqual(buy.frame.minY, app.frame.minY + 16)
    XCTAssertTrue(app.staticTexts["paywall.sale"].exists)
    XCTAssertTrue(app.staticTexts["paywall.benefit.noAds"].exists)
    XCTAssertTrue(app.staticTexts["paywall.legal"].exists)
    let shot = XCTAttachment(screenshot: app.screenshot())
    shot.name = "removeads-sale-injected"
    shot.lifetime = .keepAlways
    add(shot)
    try await session.setSimulatedError(.generic(.userCancelled), forAPI: .purchase)
    buy.tap()
    let ready = XCTNSPredicateExpectation(predicate: NSPredicate(format: "enabled == true"), object: buy)
    XCTAssertEqual(XCTWaiter.wait(for: [ready], timeout: 20), .completed)
    XCTAssertTrue(app.buttons["paywall.close"].exists)
    // StoreKit's local cancellation can surface as STORE_PROBLEM. Both outcomes must preserve ownership and retry.
    if app.alerts["Purchase not completed"].exists { app.alerts["Purchase not completed"].buttons["OK"].tap() }
    XCTAssertTrue(buy.isEnabled)
    XCTAssertTrue(app.buttons["paywall.close"].exists)
    try await session.setSimulatedError(.generic(.networkError(URLError(.notConnectedToInternet))), forAPI: .purchase)
    buy.tap()
    XCTAssertTrue(app.alerts["Purchase not completed"].waitForExistence(timeout: 20))
    app.alerts["Purchase not completed"].buttons["OK"].tap()
    XCTAssertTrue(buy.isEnabled)
    try await session.setSimulatedError(nil, forAPI: .purchase)
    buy.tap()
    let purchased = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: app.buttons["paywall.close"])
    XCTAssertEqual(XCTWaiter.wait(for: [purchased], timeout: 30), .completed)
    XCTAssertFalse(entry.exists)
    for _ in 0..<6 {
      if app.buttons["settings.restore"].isHittable { break }
      app.swipeUp()
    }
    app.buttons["settings.restore"].tap()
    XCTAssertTrue(app.alerts["Restore Purchases"].waitForExistence(timeout: 30))
    XCTAssertTrue(app.alerts["Restore Purchases"].staticTexts["Remove Ads restored."].exists, app.debugDescription)
    app.alerts["Restore Purchases"].buttons["OK"].tap()
  }
  @available(iOS 17.0, *)
  @MainActor
  func testRevenueCatStoreKitShardRecovery() async throws {
    continueAfterFailure = false
    let session = try SKTestSession(configurationFileNamed: "Evade")
    session.resetToDefaultState()
    defer { session.resetToDefaultState() }
    session.disableDialogs = true
    session.clearTransactions()
    let app = XCUIApplication(bundleIdentifier: "com.liorpolak.evade")
    app.launchArguments = ["-uitest", "YES", "-rc.rating_prompt_after_tasks", "0"]
    app.launch()
    let balance = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Diamonds:")).firstMatch
    XCTAssertTrue(balance.waitForExistence(timeout: 30), app.debugDescription)
    let previous = Int(balance.label.components(separatedBy: CharacterSet.decimalDigits.inverted).joined()) ?? 0
    balance.tap()
    let buy = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Buy 100 diamonds")).firstMatch
    XCTAssertTrue(buy.waitForExistence(timeout: 45), app.debugDescription)
    buy.tap()
    app.buttons["Dismiss diamonds sheet"].tap()
    let delivered = expectation(for: NSPredicate(format: "label BEGINSWITH %@", "Diamonds: \(previous + 100)"), evaluatedWith: balance)
    await fulfillment(of: [delivered], timeout: 45)
    app.terminate()
    app.launch()
    XCTAssertTrue(balance.waitForExistence(timeout: 15))
    XCTAssertTrue(balance.label.hasPrefix("Diamonds: \(previous + 100)"), balance.label)
    app.terminate()
    _ = try await session.buyProduct(identifier: "com.liorpolak.evade.diamonds100")
    app.launch()
    let recovered = expectation(for: NSPredicate(format: "label BEGINSWITH %@", "Diamonds: \(previous + 200)"), evaluatedWith: balance)
    await fulfillment(of: [recovered], timeout: 45)
  }
  func testRewardedAdSmoke() throws {
    guard ProcessInfo.processInfo.environment["EVADE_LIVE_AD_SMOKE"] == "1" else {
      throw XCTSkip("Opt-in network/account smoke: EVADE_LIVE_AD_SMOKE=1; requires live UMP and AdMob serving.")
    }
    continueAfterFailure = false
    let session = try SKTestSession(configurationFileNamed: "Evade")
    session.resetToDefaultState()
    defer { session.resetToDefaultState() }
    session.disableDialogs = true
    session.clearTransactions()
    let app = XCUIApplication(bundleIdentifier: "com.liorpolak.evade")
    app.launchArguments = ["-rc.rating_prompt_after_tasks", "0", "-rc.ads_interstitial_enabled", "false"]
    app.launch()
    let skip = app.buttons.matching(NSPredicate(format: "label ==[c] %@", "Skip")).firstMatch
    if skip.waitForExistence(timeout: 8) { skip.tap() }
    // UMP may show its own explainer before the OS tracking prompt.
    if app.buttons["Continue"].waitForExistence(timeout: 10) { app.buttons["Continue"].tap() }
    let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    if springboard.buttons["Ask App Not to Track"].waitForExistence(timeout: 8) { springboard.buttons["Ask App Not to Track"].tap() }
    XCTAssertTrue(app.buttons["menu.play"].waitForExistence(timeout: 15), app.debugDescription)
    let balance = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Diamonds:")).firstMatch
    XCTAssertTrue(balance.waitForExistence(timeout: 5))
    balance.tap()
    let watch = app.buttons["Watch ad · +10"]
    XCTAssertTrue(watch.waitForExistence(timeout: 5))
    let ready = expectation(for: NSPredicate(format: "enabled == true"), evaluatedWith: watch)
    wait(for: [ready], timeout: 40)
    watch.tap()
    XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 20), app.debugDescription)
    let ad = XCTAttachment(screenshot: app.screenshot()); ad.name = "rewarded-test-ad"; ad.lifetime = .keepAlways; add(ad)
    app.terminate()
  }


  @available(iOS 17.0, *)
  @MainActor
  func testFirebaseDebugEvents() async throws {
    continueAfterFailure = false
    let session = try SKTestSession(configurationFileNamed: "Evade")
    session.resetToDefaultState()
    defer { session.resetToDefaultState() }
    session.disableDialogs = true
    session.clearTransactions()
    let app = XCUIApplication(bundleIdentifier: "com.liorpolak.evade")
    app.launchArguments = ["-FIRDebugEnabled", "-rc.rating_prompt_after_tasks", "1", "-rc.ads_interstitial_enabled", "false"]
    app.launch()
    let skip = app.buttons.matching(NSPredicate(format: "label ==[c] %@", "Skip")).firstMatch
    if skip.waitForExistence(timeout: 5) { skip.tap() }
    XCTAssertTrue(app.buttons["menu.settings"].waitForExistence(timeout: 20))
    app.buttons["menu.settings"].tap()
    let entry = app.buttons["settings.paywall"]
    for _ in 0..<5 {
      if entry.exists && entry.isHittable { break }
      app.swipeUp()
    }
    XCTAssertTrue(entry.waitForExistence(timeout: 30))
    entry.tap()
    app.buttons["paywall.purchase"].tap()
    let purchased = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: app.buttons["paywall.close"])
    XCTAssertEqual(XCTWaiter.wait(for: [purchased], timeout: 30), .completed)
    app.buttons["settings.back"].tap()
    app.buttons["menu.play"].tap()
    let start = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    start.press(forDuration: 0.1, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.6, dy: 0.5)))
    XCTAssertTrue(app.buttons["results.menu"].waitForExistence(timeout: 15))
    let notNow = app.buttons["Not Now"].firstMatch
    if notNow.waitForExistence(timeout: 15) { notNow.tap() }
    let share = app.buttons["results.share"]
    let shareReady = XCTNSPredicateExpectation(predicate: NSPredicate(format: "enabled == true"), object: share)
    XCTAssertEqual(XCTWaiter.wait(for: [shareReady], timeout: 15), .completed)
    share.tap()
    let copy = app.cells["Copy"].firstMatch
    XCTAssertTrue(copy.waitForExistence(timeout: 10), app.debugDescription)
    copy.tap()
    Thread.sleep(forTimeInterval: 5)
  }

}
