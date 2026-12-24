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
    private func makeSyncFixture() -> (AppModel, EvadeAccountSync) {
        let url = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        addTeardownBlock { try? FileManager.default.removeItem(at: url) }
        let model = AppModel(persistence: Persistence(url: url))
        return (model, EvadeAccountSync(model: model))
    }

    @MainActor
    func testResetDeletesSyncedProgressButPreservesPurchases() async {
        let (model, sync) = makeSyncFixture()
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

    @MainActor
    func testSnapshotOnlyCaptureAndResetKeepCommerceAndDeleteScores() async {
        let (model, sync) = makeSyncFixture()
        var snapshot = model.data
        snapshot.commerce.balance = 250
        snapshot.commerce.processedGrants = ["pay-1"]
        snapshot.commerce.owned.playerColor.append("cyan")
        snapshot.highscores = [HighscoreEntry(score: 42, date: "2026-12-01")]
        model.replace(snapshot)
        let saved = await sync.loadLocal(collection: "records")
        XCTAssertEqual(model.balance, 250)
        XCTAssertEqual(model.data.commerce.processedGrants, ["pay-1"])
        model.replace(snapshot)
        model.resetProgress()
        let reset = await sync.loadLocal(collection: "records")
        XCTAssertFalse(reset.isEmpty)
        XCTAssertTrue(reset.allSatisfy(\.deleted))
        XCTAssertEqual(Set(reset.map(\.id)), Set(saved.map(\.id)))
        await sync.applyLocal(collection: "records", records: saved)
        XCTAssertEqual(model.bestScore, 0)
        XCTAssertEqual(model.balance, 250)
        XCTAssertTrue(model.isOwned(category: .playerColor, id: "cyan"))
        XCTAssertEqual(model.applyPurchaseGrant(id: "pay-1", shards: 250), 0)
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
