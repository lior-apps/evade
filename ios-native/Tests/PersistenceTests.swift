@testable import Evade
import XCTest

/// Hosted unit tests. Tonight's gate is compile-only; these assert migrator wiring without a live AsyncStorage dump.
final class PersistenceTests: XCTestCase {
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
}
