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
    @State private var accounts: Accounts

    static let identity = AppIdentity(name: "Evade", slug: "evade", appStoreID: "6846003344")

    private static let paywall = PaywallContent(
        features: [
            "Uninterrupted arcade runs",
            "No interstitial breaks after a run",
            "Keep the hazard field clear of ads"
        ],
        removeAdsNote: "Diamond cosmetics stay available in the shop."
    )

    private static let explanation =
        "Allow tracking to help measure ad performance. You can play without tracking."

    init() {
        // LaunchFlags.prepare configures Firebase when GoogleService-Info.plist is bundled.
        LaunchFlags.prepare()
        let tutorial = Tutorial(app: "evade")
        let model = AppModel()
        let sync = EvadeAccountSync(model: model)
        model.bindAccountSync(sync)
        let defaults = evadeDefaultFlags()
        let monetization = Monetization(flags: RemoteFlags.resolve(defaults: defaults))
        let offline = LaunchFlags.offline
        if !offline { GameCenter.shared.authenticate() }
        let seedLegacy = CommandLine.arguments.contains("-seed-legacy-fixtures")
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
        let googleClientID = Bundle.main.object(forInfoDictionaryKey: "GIDClientID") as? String ?? ""
        // AsInstalled seeds use OfflineAccountAuth so signed-in chrome does not need Firebase.
        let auth: AccountAuthServing = (offline || seedLegacy)
            ? OfflineAccountAuth()
            : FirebaseAccountAuth(googleClientID: googleClientID)
        let remote: AccountRemoteServing = (offline || seedLegacy)
            ? OfflineAccountRemote()
            : FirebaseAccountRemote(collections: sync.collections)
        let accounts = Accounts(
            slug: Self.identity.slug,
            source: sync,
            auth: auth,
            remote: remote,
            purchases: purchases
        )
        accounts.enabled = AccountFlags.accountsEnabled()
        sync.attach(accounts: accounts)
        accounts.start()
        QuickActionDelegate.route = { type in
            // Deep links / Play quick action land in later slices.
            type == "com.liorpolak.evade.play"
        }
        _tutorial = State(initialValue: tutorial)
        _model = State(initialValue: model)
        _purchases = State(initialValue: purchases)
        _monetization = State(initialValue: monetization)
        _ads = State(initialValue: ads)
        _accounts = State(initialValue: accounts)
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
                .environment(accounts)
                .ads(ads)
                .environment(\.shellTheme, Theme.shell)
                .preferredColorScheme(model.appearance.scheme)
                .tint(Theme.accent)
        }
    }
}
