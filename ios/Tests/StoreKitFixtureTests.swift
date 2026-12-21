import AppKitCore
import AppKitShell
@testable import Evade
@preconcurrency import StoreKitTest
import XCTest

/// Remove Ads is priced from Evade.storekit. The session also registers that file for this app on the simulator, so
/// the Maestro flows that follow in `make e2e-ios` (launched with `-storekit-fixture`) show the same price.
@MainActor
final class StoreKitFixtureTests: XCTestCase {
    private var session: SKTestSession?

    override func setUp() async throws {
        let session = try SKTestSession(configurationFileNamed: "Evade")
        self.session = session
        session.resetToDefaultState()
        session.clearTransactions()
        session.disableDialogs = true
    }

    func testAllDiamondPacksHaveStorePrices() async {
        let prices = await ShopView.packPrices()
        XCTAssertEqual(prices.count, 3)
        XCTAssertEqual(Set(prices.keys), Set(evadeShardPacks().map(\.productId)))
        XCTAssertTrue(prices.values.allSatisfy { !$0.isEmpty })
        XCTAssertNil(Bundle.main.object(forInfoDictionaryKey: "AdBannerUnitID"))
    }

    func testRemoveAdsIsTheOnlyPaywallProductAndHasAStorePrice() async throws {
        let purchases = Purchases(ids: evadeProductIds(), appName: EvadeApp.identity.name)
        XCTAssertTrue(purchases.removeAdsOnly)
        await purchases.load()
        let removeAds = try XCTUnwrap(purchases.products[.removeAds], "Remove Ads missing from Evade.storekit")
        XCTAssertEqual(removeAds.price, Decimal(string: "2.99"))
        XCTAssertFalse(purchases.price(.removeAds).isEmpty)
    }
}
