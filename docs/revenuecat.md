> Historical Expo release notes. See [the native build guide](../README.md) for the current app.

# RevenueCat purchases, 1.1.1 (6)

The owner's December 11 instruction supersedes CROSS_PLATFORM.md's old Evade exception. RevenueCat is the only purchase implementation. There is no custom verifier, wallet endpoint, D1 ledger or backend deployment. Static web builds remain possible through Expo; the old Pages API wrapper was deleted.

Installed react-native-purchases 11.1.1, the latest CocoaPods-compatible 11.x release. The current 12.1.0 requires SPM/Expo 58, while this app uses Expo 54. The SDK autolinks; it has no Expo config plugin to register. The local withAppPrivacyManifest finalizer copies the reviewed privacy/PrivacyInfo.xcprivacy after Expo’s merge (which otherwise preserves old linked flags and inserts tracking keys). The local withPodDeploymentTargets plugin applies RevenueCat's documented Xcode 27 resource-bundle deployment-target workaround after React Native's post_install.

Sources checked December 11:
- https://www.revenuecat.com/docs/getting-started/installation/expo
- https://www.revenuecat.com/docs/known-store-issues/xcode-27/cocoapods-deployment-target-error
- https://www.revenuecat.com/docs/test-and-launch/sandbox/apple-app-store

Only public iOS/Android SDK keys are tracked. configure is called once per process without appUserID; RevenueCat creates its anonymous identity. The current offering is filtered by the four known package IDs and their matching store product IDs. iOS and Android share the com.liorpolak.evade product IDs. Unknown packages are ignored. Store prices are never synthesized.

Remove Ads comes only from customerInfo.entitlements.active.remove_ads on launch, listener updates, purchase and restore. No accounts or cross-platform purchase transfer. Restore reports success, no entitlement or a connection/account failure.

Purchased diamonds come from customerInfo.nonSubscriptionTransactions. Each known product credits its catalog amount once per transactionIdentifier. The persisted evade-commerce snapshot holds balance, cosmetics and processedGrants together; writes are serialized. Startup and every customer-info update reconcile the same history. Failed writes reject delivery and retry; a crash before the snapshot lands leaves no transaction marker, so the next launch credits it. Existing shard/cosmetic progress migrates unchanged; retired wallet credentials are removed. Reset gameplay does not clear commerce.

Consumable history and progress are installation scoped. Clearing application data can lose local progress; Restore does not promise cross-device diamonds. RevenueCat purchase history under its anonymous ID is disclosed in site/privacy-section.html, store/privacy-label.md and the generated app privacy manifest.

The StoreKit configuration in tests/ios/Evade.storekit contains all four real product IDs. The native test uses the actual RevenueCat SDK and SKTestSession, while unit tests use an SDK fixture with the actual commerce store and restart from persisted snapshots. Native test outcomes and store configuration errors are recorded in DELIVERY.md.
