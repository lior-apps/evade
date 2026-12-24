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
    @State private var accounts: Accounts?
    @State private var iCloud: ICloudSync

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
        Theme.styleNavigationBarAfterLaunch()
        let tutorial = Tutorial(app: "evade")
        let model = AppModel()
        let sync = EvadeAccountSync(model: model)
        model.bindAccountSync(sync)
        let defaults = evadeDefaultFlags()
        let monetization = Monetization(flags: RemoteFlags.resolve(defaults: defaults))
        let offline = LaunchFlags.offline
        if offline, UserDefaults.standard.string(forKey: "scores_fixture") == "seeded" { model.seedScoresFixture() }
        if !offline { GameCenter.shared.authenticate() }
        let purchases = Purchases(
            ids: evadeProductIds(),
            appName: Self.identity.name,
            sellsRemoveAds: true,
            saved: monetization.state.entitlement,
            forced: Self.forced,
            apiKey: offline ? "" : nil
        )
        let ads = Ads(monetization: monetization, disabled: offline)
        let accounts = Accounts.configured(
            slug: Self.identity.slug,
            source: sync,
            purchases: purchases,
            offline: offline,
            fixtureSignedIn: offline && UserDefaults.standard.string(forKey: "account_fixture") == "signed-in"
        )
        let iCloud = ICloudSync(
            source: sync,
            detail: "Sync scores, diamonds, cosmetics and gameplay settings across your Apple devices."
        )
        sync.attach(accounts: accounts, iCloud: iCloud)
        _iCloud = State(initialValue: iCloud)
        iCloud.start()
        accounts?.start()
        monetization.start(purchases: purchases, defaults: defaults)
        QuickActionDelegate.route = { type in
            guard type == "com.liorpolak.evade.play" else { return false }
            tutorial.isPresented = false
            model.destination = .play
            return true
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
                .onOpenURL { url in
                    if Accounts.handleGoogleURL(url) { return }
                    guard let destination = AppModel.Destination(url: url) else { return }
                    tutorial.isPresented = false
                    model.destination = destination
                }
                .appShell(identity: Self.identity, paywall: Self.paywall, explanation: Self.explanation)
                .environment(model)
                .environment(purchases)
                .environment(monetization)
                .environment(tutorial)
                .environment(accounts)
                .environment(iCloud)
                .ads(ads)
                .environment(\.shellTheme, Theme.shell)
                .preferredColorScheme(model.appearance.scheme)
                .tint(Theme.accentText)
        }
    }
}
