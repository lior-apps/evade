import AppKitAds
import AppKitCore
import AppKitShell
import AppKitUI
import SwiftUI

@main
struct EvadeApp: App {
    @UIApplicationDelegateAdaptor(QuickActionDelegate.self) private var appDelegate
    @State private var model: AppModel
    @State private var purchases: Purchases
    @State private var monetization: Monetization
    @State private var ads: Ads
    @State private var tutorial: Tutorial

    static let identity = AppIdentity(name: "EVADE", slug: "evade", appStoreID: "6846003344")

    private static let paywall = PaywallContent(
        features: [
            "Uninterrupted arcade runs",
            "No interstitial breaks after a run",
            "Keep the hazard field clear of ads"
        ],
        removeAdsNote: "Diamond cosmetics stay available in the shop."
    )

    private static let explanation =
        "Ads keep EVADE free. Allowing tracking lets Google show ads that fit you better. "
            + "The game works the same either way."

    init() {
        LaunchFlags.prepare()
        let tutorial = Tutorial(app: "evade")
        let model = AppModel()
        let defaults = evadeDefaultFlags()
        let monetization = Monetization(flags: RemoteFlags.resolve(defaults: defaults))
        let offline = LaunchFlags.offline
        let purchases = Purchases(
            ids: evadeProductIds(),
            appName: Self.identity.name,
            sellsRemoveAds: true,
            saved: monetization.state.entitlement,
            forced: Self.forced,
            apiKey: offline ? "" : nil
        )
        let ads = Ads(monetization: monetization, disabled: offline)
        monetization.start(purchases: purchases, defaults: defaults)
        QuickActionDelegate.route = { type in
            // Deep links / Play quick action land in later slices.
            type == "com.liorpolak.evade.play"
        }
        _tutorial = State(initialValue: tutorial)
        _model = State(initialValue: model)
        _purchases = State(initialValue: purchases)
        _monetization = State(initialValue: monetization)
        _ads = State(initialValue: ads)
    }

    private static var forced: Entitlement? {
        if LaunchFlags.forcePro {
            return Entitlement(removeAds: true, pro: false, source: .removeAds, expiresAt: nil)
        }
        return LaunchFlags.offline ? .free : nil
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .appShell(identity: Self.identity, paywall: Self.paywall, explanation: Self.explanation)
                .environment(model)
                .environment(purchases)
                .environment(monetization)
                .environment(tutorial)
                .ads(ads)
                .environment(\.shellTheme, Theme.shell)
                .preferredColorScheme(model.appearance.scheme)
                .tint(Theme.accent)
        }
    }
}
