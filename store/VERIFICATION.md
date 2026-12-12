# Accounts and tablet build 7 verification — 2026-12-11

The current local candidate is 1.2.0 (7) on `feat/1.2.0`. Lint, strict TypeScript, Knip and 95 unit tests pass. Final Maestro passes 7/7 on iPhone, iPad and Samsung, and 14/14 across the small/large tablet viewports. The signed IPA and AAB are verified; all 37 IPA privacy manifests pass. The Apple capability is enabled and both Android SHA-1 fingerprints are registered. Apple account deletion remains blocked by missing Firebase code-flow keys, which this run forbids entering. Real provider consent/authenticated sync and physical controller/pointer checks remain unverified. See [DELIVERY.md](../DELIVERY.md) and [release-status.json](release-status.json) for exact evidence and hashes. No upload, push, backend deployment or site deployment occurred. Material below is historical.

---

# RevenueCat build 6 verification — 2026-12-11

The current candidate is 1.1.1 (6). See [DELIVERY.md](../DELIVERY.md) and [release-status.json](release-status.json) for current artifacts and hashes. Lint, strict TypeScript and Knip pass; 60 unit tests, 2 selected native UI tests, 4/4 iOS Maestro flows and 4/4 Samsung flows pass. All 23 IPA privacy manifests validate. RevenueCat is the only purchase path; backend/ and its Pages API wrapper are deleted. Samsung was upgraded in place with its original signing certificate; BEST 21 and diamonds 0 survived. Real-store purchases were not exercised; the real SDK passed the local StoreKit purchase/restart/recovery test. The material below is historical.

---

# iOS candidate verification — 2026-12-11

Final runtime source: `76ba5d7` on `feat/diamonds-tutorial-analytics` in `/Users/liorpollak/Web/apps/evade`. The delivery worktree ends at older runtime `50b06e9`; it was preserved. Concurrent metadata/screenshots commit `6eafae5` was preserved; listing URLs, keywords and unconfigured-feature claims were corrected afterward.

- `npm run check`: passed (Biome and tsgo).
- `npm test`: 51 passed, zero failures; covers billing recovery/verification, provider gates, durable grants, ad consent/reward timing, audio, scenes, movement and tutorial/debug behavior.
- `npm --prefix backend run check`: syntax check plus 21 passing tests; no live store purchase claimed.
- `npx expo export --platform ios --output-dir build/ios-submission-2026-12-11/js-export`: passed with production Hermes bundle.
- `npx expo prebuild --platform ios --no-install` and `pod install`: passed; regenerated moved CocoaPods absolute paths. CocoaPods required network access for its existing dependencies.
- Listing assertions: name 20/30, subtitle 21/30, keywords 63/100; comma-separated, no spaces, unique, no repeated name/subtitle words. Exact owner-provided support/privacy/terms URLs and email recorded. URL-live check remains false as requested.
- Release environment: iOS interstitial/rewarded unit IDs and purchase verifier URL are unset; no local env file. Production ad constants have no test-ID fallback, and the ad manager exits before consent/SDK initialization without units. Consumable checkout requires a configured provider plus store prices; unavailable pack buttons are hidden. Remove Ads is hidden without a store price. Existing entitlement restoration and earned currency/cosmetics are preserved.

No physical device installation/launch, Android work, store mutation, upload, push or submission was performed. Previous physical/web/Android proof below is historical. New screenshots arrived from another session in `store/screenshots/`; their exact candidate/build provenance was not verified here, so the final-build screenshot gate is false. No new security-audit claim is made; the prior audit report below is historical.

Build logs, JS export, archive and IPA are under ignored `build/ios-submission-2026-12-11/`. Archive and App Store export both succeeded. `codesign --verify --deep --strict` passed on the extracted IPA. Embedded provisioning confirms team `KQU2J94F2F`, exact bundle `com.liorpolak.evade`, no device list and no debug entitlement. Exported version is 1.1.0 (2); destination is `export`. IPA: `build/ios-submission-2026-12-11/export/evade.ipa` (21,117,693 bytes). SHA-256: `3f501965a95fd8ca89438662120f5acce1a12627de8b24daa096cf77cc24d8a7`. Profile expiry: 2027-12-04T10:23:00Z. Full artifact/signing data is in `release-status.json`. `DELIVERY.md` starts with the remaining owner steps.

## Historical verification (2026-12-04)

# Evade release verification — 2026-12-04

The redesigned game runs on the connected Samsung SM-A075F (Android 16) and iPhone 17 Pro Max (iOS 27.2.1). Physical evidence is retained locally in `build/evidence/physical/` and excluded from Git.

Evade: standalone Android hold/drag run reached 21 points and Retry; signed iPhone UI test passed menu, instructions, hold/drag, release and Retry (13.693 seconds, zero failures). Lint/typecheck, 16 app tests and 5 purchase-verifier tests passed.

App Store distribution IPA exported and signature verified. Dedicated production upload signing keys were created separately for each Android app, with credentials retained only in ignored local files. Artifact details are in `release-status.json`; signing alone does not prove store ownership.

No App Store/Google Play upload, review submission or release succeeded. App Store Connect rejected upload because the configured bundle has no app record. Store access/product configuration, live purchase/restore and production ads remain unverified. Support email is deliberately unset at the owner's request; public policies/support pages and questionnaires must be completed before submission.

Evade retains 19 dependency audit findings (9 high, 10 moderate); do not treat it as a clean security audit.

Final runtime `50b06e9`: the shared balance sheet opens from MainMenu and Shop on both physical phones. All three soundtrack choices and persisted selection/mute passed; Android system playback confirmed one actual player, zero when muted. Final iPhone UI test20.757s, zero failures. Three shard pack sizes and Watch ad choice are visible and disabled without real provider/store setup. No simulated transaction/ad was credited. Final signed packages and source hashes are under ignored `build/balance-native-2026-12-04/`, with current paths/hashes in the release ledger. App44 tests, backend21 tests, required lint/typecheck and live narrow-screen Pages sheet checks passed. Old packages are superseded by the balance-sheet candidates.

## Local iOS build 3 — 2026-12-11

Supersedes the build 2 artifact above. Production iOS JS export, signed Release archive and App Store export (`destination=export`) succeeded from the current work branch, including fix `76ba5d7` and the coordinator’s original synthesized sounds. Exported IPA version/build is **1.1.0 (3)**; strict deep signature and distribution profile verified for team `KQU2J94F2F`. Both replacement sounds match the source bytes in the IPA.

IPA: `/Users/liorpollak/Web/apps/evade/build/ios-submission-2026-12-11-build3/export/evade.ipa`

SHA-256: `cc6bed8d19690945baaafe900c1872243b9028e09850b6ab882c7c0fe107dea3`

Evidence and build logs: `build/ios-submission-2026-12-11-build3/`. Lint/typecheck and all 51 app tests passed. Initial sandbox Xcode/security-service attempts failed; both succeeded with required local access. No upload, App Store Connect changes, push or Android work performed. Build 2’s earlier upload is user-reported; build 3 remains local.
## iOS 1.1.1 build 5 privacy follow-up

Removed `NSPrivacyTracking` and `NSPrivacyTrackingDomains` from the app's own Expo privacy manifest configuration and incremented the iOS build number from 4 to 5. Collected-data entries and per-type tracking flags are unchanged. Expo prebuild retained the old keys in the existing generated native plist, so removed those stale native keys before archiving as well.

Rebuilt with the same Release archive/signing settings and export-only `store/ios-ExportOptions.plist` as build 4. Local IPA: `/Users/liorpollak/Web/apps/evade/build/ios-1.1.1-build5/app-store/evade.ipa`; SHA-256 `87a3e1b36f1395a8e25d83317bb3b702d378e4d1366024946177c11d2e43e833`. Version/build verified as 1.1.1 (5). Strict deep codesign and App Store distribution profile checks passed.

Unzipped and parsed every packaged `PrivacyInfo.xcprivacy`: **21 checked, zero invalid**. None has tracking true with no domains, or domains with tracking other than true. The app's own manifest omits both keys, and its collected-data entries exactly match the preserved config. Detailed report: `build/ios-1.1.1-build5/ipa-verification.json`. This is local validation, not an Apple submission result. Build 5 was not installed on a physical iPhone. No upload, push, account changes or audio changes. Existing iOS physical/UI evidence below belongs to earlier builds.
