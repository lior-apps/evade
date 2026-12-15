@testable import Evade
import XCTest

/// Hosted unit tests for migrator wiring and AsInstalled seed fixtures.
final class PersistenceTests: XCTestCase {
    func testNativeLinks() throws {
        let account = try XCTUnwrap(URL(string: "evade://settings/account"))
        let play = try XCTUnwrap(URL(string: "evade://play"))
        let callback = try XCTUnwrap(URL(string: "other://settings"))
        XCTAssertEqual(AppModel.Destination(url: account), .settings)
        XCTAssertEqual(AppModel.Destination(url: play), .play)
        XCTAssertNil(AppModel.Destination(url: callback))
    }

    func testDataRoundTrip() {
        let empty = evadeDataFromJson(json: "")
        let json = evadeDataToJson(data: empty)
        let back = evadeDataFromJson(json: json)
        XCTAssertEqual(back.commerce.balance, empty.commerce.balance)
        XCTAssertEqual(back.settings.handedness, empty.settings.handedness)
    }

    func testProductIdsExposeRemoveAds() {
        let ids = evadeProductIds()
        XCTAssertEqual(ids.removeAds, "com.liorpolak.evade.removeads")
        XCTAssertEqual(evadeShardPacks().count, 3)
    }

    func testSeededLegacyFixturesMigrateBalanceScoresAndCosmetics() {
        LegacyStore.seedMigratorFixtures()
        let legacy = LegacyStore.read()
        XCTAssertNotNil(legacy.commerce)
        XCTAssertNotNil(legacy.settings)
        XCTAssertNotNil(legacy.highscores)
        let result = evadeMigrate(legacy: legacy, nativeJson: nil, flags: evadeDefaultFlags())
        XCTAssertEqual(result.data.commerce.balance, 100)
        XCTAssertEqual(result.data.settings.handedness, "left")
        XCTAssertEqual(result.data.highscores.first?.score, 42)
        XCTAssertTrue(result.data.commerce.owned.playerColor.contains("cyan"))
        XCTAssertTrue(result.data.migrationV1Done)
    }
}
