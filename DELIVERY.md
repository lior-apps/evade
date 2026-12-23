# Evade delivery

Older entries, including the React Native and Expo era, live in git history (`git log -p -- DELIVERY.md`).

## Current release: 1.0.0 (iOS build 28, Android versionCode 28)

Native SwiftUI and Compose shells over the shared Rust core. Both platforms are `unreleased` in `store/changelog.json`. Build 28 is the review-trust pass: no remote value, launch argument or date changes what review sees, `store/review-notes.md` describes this build, and account deletion removes the account's cloud data in all Lior Polak apps. Nothing here records an upload, review submission or store-console change.

Evidence on disk:
- `store/release-status.json`, `store/screenshots/`, `store/screenshots.json`: gate record and screenshot inventories. They predate the native shells (Expo build 9) and must be regenerated before any submission claim.
- `store/evidence/review/`, `store/evidence/review-tour/`, `store/evidence/human-test-shots/`: review captures and the human-test fixes listed in `store/human-test.md`.
- `store/privacy-label.md`, `store/data-safety.md`, `store/review-notes.md`, `store/listing.en-US.json`, `store/listing.es-MX.json`: store declarations and copy. Listing limits last asserted: name 20/30, subtitle 21/30, keywords 63/100, unique and comma-separated.
- The IPA privacy check (`make ipa`) validates every `PrivacyInfo.xcprivacy`, ours and the SDKs'. `make gate-pre APP=evade` byte-scans the IPA for the sample AdMob unit.
- Audio: three CC0 soundtracks by Juhani Junkala plus two synthesized effects, credits in `design/audio/`.

Not re-verified on the native shells in this repo: physical-device passes, cold-launch timing, Dynamic Type and VoiceOver, offline and permission-denied runs, sandbox purchase and restore, store screenshots. See Open.

## Next version: consistency pass (branch style/consistency, not shipped)

Refinement on top of 1.0.0, no new design language. `DESIGN.md` and `.impeccable/design.json` record the hazard-field
tokens; `ios/App/Model/Theme.swift` and `android/.../ui/Theme.kt` hold them in code. Every pushed screen now titles in
the system bar (iOS inline display title over a transparent bar, Android small start-aligned TopAppBar); one type
scale (hero 96, headline 60, title 26, label 17 tracked Barlow; system for sentences); one margin (24), one readable
column (600, centred on iPad and tablets), one banner (5:2), square primary and secondary buttons in the run sheets,
and `accentText` (#6B5300 on bone) so yellow-as-text passes AA in light mode. Before/after contact sheets:
`app-machine/ops/consistency-2026-12-16/runs/evade/`.

Round 2 (independent review, 2026-12-18): one Settings header style on iOS and the 648 column on iPad Settings; the
same column width on Android; grouped numbers on Android ("1,840"); centred game over on Android; the Handedness help
on both platforms; matching Settings icons; a `Link` text style and a `tight` (4) spacing token; bone instead of white
on the run screen; the menu balance on the wordmark baseline; a primary button that grows with font scale. A
`scores_fixture=seeded` launch switch (UI tests only) seeds four runs for captures. The store screenshots are not
reshot in this pass (FOLLOWUPS.md).

## Open

- Apple token revocation on deletion now uses fresh authorization. Firebase team, key ID and Services ID verified on 2026-12-21. Test with a disposable Apple account before public release.
- Replace the old ReviewTour before attaching it to a review; the build 9 tour exposes a sandbox email and existing progress.
- Reconcile the US price sheet with the audited $1.99 Remove Ads price and confirm storefront amounts before quoting prices.
- Refresh `store/release-status.json` and the Android screenshot hashes for the native build, keeping physical and simulator results apart.
- Review dependency loopback strings and confirm release endpoints are production-only.
- Clean up licence punctuation and name Evade on the shared Terms page.
- Recheck store privacy declarations, support copy and listing details against the final packages.
- Android release: permissions, the failed Maestro flow, physical smoke, billing, analytics, accessibility, screenshots and Data safety.
- Expand native unit coverage; repeat live purchase, restore, ad delivery and analytics checks.
- Android tablet emulator failed three times in the GPU runtime; no tablet pass is claimed.
- `store/inapp/ios.json` and `store/inapp/android.json` (rendered by `app-machine/bin/changelog.py inapp`) are not read by either shell yet. Settings > About > What's new should show the bundled changelog in the next version.
