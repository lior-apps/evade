@testable import Evade
import XCTest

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

    @MainActor
    func testResetDeletesSyncedProgressButPreservesPurchases() async {
        let url = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: url) }
        let model = AppModel(persistence: Persistence(url: url))
        let sync = EvadeAccountSync(model: model)
        model.handedness = "left"
        model.grantScoreShards(score: 42, txId: "run", dateISO: "2026-12-01T00:00:00Z")
        model.applyPurchaseGrant(id: "pack", shards: 100)
        let saved = await sync.loadLocal(collection: "records")
        model.resetProgress()
        let reset = await sync.loadLocal(collection: "records")
        XCTAssertTrue(reset.contains { $0.id == "setting:handedness" && $0.deleted })
        XCTAssertTrue(reset.contains { $0.id.hasPrefix("score:") && $0.deleted })
        await sync.applyLocal(collection: "records", records: saved)
        XCTAssertEqual(model.bestScore, 0)
        XCTAssertEqual(model.handedness, "right")
        XCTAssertEqual(model.balance, 100)
        XCTAssertEqual(model.applyPurchaseGrant(id: "pack", shards: 100), 0)
    }

    func testProductIdsExposeRemoveAds() {
        let ids = evadeProductIds()
        XCTAssertEqual(ids.removeAds, "com.liorpolak.evade.removeads")
        XCTAssertEqual(evadeShardPacks().count, 3)
    }

    @MainActor
    func testNativeSaveRestoresProgressAndPreventsDoubleCredit() {
        let url = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: url) }
        let store = Persistence(url: url)
        let original = AppModel(persistence: store)
        original.handedness = "left"
        original.grantScoreShards(score: 42, txId: "run", dateISO: "2026-12-01T00:00:00Z")
        XCTAssertEqual(original.applyPurchaseGrant(id: "purchase", shards: 500), 500)
        XCTAssertTrue(original.buyCosmetic(category: .playerColor, id: "cyan"))

        let restored = AppModel(persistence: store)
        XCTAssertEqual(restored.applyPurchaseGrant(id: "purchase", shards: 500), 0)
        XCTAssertEqual(restored.balance, original.balance)
        XCTAssertEqual(restored.bestScore, 42)
        XCTAssertEqual(restored.handedness, "left")
        XCTAssertTrue(restored.isOwned(category: .playerColor, id: "cyan"))
    }
}
