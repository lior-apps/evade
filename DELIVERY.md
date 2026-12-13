# Evade 1.0.0 (9) · 2026-12-12

This entry supersedes build 8 below. The final runtime is 2926f1e. Build 9 was never uploaded. Use only the fixed IPA and current AAB below. Superseded build 9 binaries and failed attempts remain under ignored build directories. Local work only. No push, upload, submission, publication or service settings changes.

## Pre-gate findings in audit order

- 1–2 do not apply. The Evade exception in Monetization v3 specifies Remove Ads and consumable diamonds. The paywall has one card, a checked one-time benefit, Close, Restore, Privacy and Terms. The SE sale test checks the entire buy button at AX5. No Pro, yearly plan, trial or notifications.
- 3, 11–13. Settings keeps the Free card and Remove Ads entry visible without prices. Shared React Native groups use platform-specific heights and corners, tinted icons and native switches. Preferences, Privacy, Support, Purchases and About follow in order. Reset and Delete are red and last in their groups. Support includes feedback, shake, rate, share and help.
- 4–5, 16. Actual particle dots, ghost silhouettes, rainbow and flame trails, six-sided hexagon and five-point star appear in play and shop previews. Inspected the six equipped simulator captures in store/review/build9, plus glow and plan.
- 6–7, 21–22. Replaced the listing references and all four store sets. Five selected shots per family lead with gameplay and exclude empty scores. The new IAP image is the physical iPhone Remove Ads sheet at $2.99. The same sandbox session showed $0.99, $3.99 and $9.99 for diamond packs. The local site has a favicon, matching gameplay and Shop images, prices and the scheduled $2.99 to $1.99 sale through January 31, 2027. Prices follow local product and sale records. Live price agreement remains a store step.
- 8–10, 20, 25. Tutorial, listing and review copy explain one diamond per 100 points. Instructions describe scoring accurately. Skip, Done and How to play replace stale labels. Support and privacy describe Google sync. ATT and the explanation describe ad measurement. Android persists Not now across launches.
- 14–15. Restore distinguishes active Remove Ads, newly credited diamonds and no purchases. Both purchase surfaces offer Retry after a failure or an eight-second timeout.
- 17–19. Results retain the collision shape, theme and color. Menu actions use four columns or two pairs. Landscape decoration stays out of the controls.
- 23–24. The version row copies build details. Failed Mail handoff offers the support address and Copy email.

## Evidence

- App Store Connect export with cloud signing. Verified Apple Distribution with codesign, 37 valid privacy manifests. The AAB uses the upload key. The iPhone runs the development-signed Release archive app. Samsung runs the same Hermes bundle as the AAB with the existing device certificate to preserve local data. Both read back 1.0.0 (9). See build/gate9/fixed/version.log and store/review/build9/android.json.
- npm run check and make check passed, 111 tests. Four simulator UI cases passed for the normal paywall, diamond recovery, sale and purchase states, and analytics actions. The separate live rewarded-ad smoke is opt-in. No real purchase was authorized.
- iOS AX5 on iPhone SE and 18 Pro Max covered 13 test executions and 55 captures including supplemental scroll views. Microphone and tracking denials were read back. A simulator-only failing URL transport returned -1009. Retry appeared in 1.41–1.75 seconds on the initial build 9 pass. This tests app requests, not OS radios. See store/review/build9/ios-ax5/summary.json.
- Seven images per family in store/screenshots/1.0.0, 1320×2868, 2064×2752, 720×1600 and 1200×1920. The normal and injected-sale paywalls are separate. Reviewed contact sheets and checked every listing path.
- Initial build 9 Maestro passed all eight flows on the iPhone simulator, iPad simulator and Samsung across resumed runs, plus two on Nexus 7. The Samsung driver disconnected during teardown after three passes. The five outstanding flows passed on restart. On 2926f1e the affected flows passed 3/3 each on iPhone, iPad and Samsung. The corrected runs covered Settings, gameplay/results and store or About capture. Full suites were not repeated after these last fixes.
- Initial Android scale 2.0 coverage included 56 compact and 49 large captures on an offline API 35 AVD with storage and microphone denied together. The highlighted enemy overlapped the score and Handedness wrapped mid-word. Fixed both in 2926f1e. Inspected the corrected 320×568 dp capture and Samsung results. Faint playfield shapes remain visible through the results backdrop. See store/review/build9/android-matrix. Android activity launches took 394–474 ms with no crash or ANR matches. Samsung retained Best 21 and balance 0.
- Both physical tours initially crashed creating GKGameCenterViewController on expo.modules.AsyncFunctionQueue. Commit 571e03a schedules the Expo UI entries on the main queue during npm install. The latest physical test opened and closed the prerelease High Score leaderboard. Earlier interrupted and failed test attempts include an unrelated system prompt, the rating sheet and remote Back and Close controls that XCTest could not see. The updated runner captures those system screens and dismisses them. No app data was cleared on either phone. This preserves owner progress and means the recording starts on the existing install.
- AsInstalled passed on the corrected iPhone app. Inspected all 42 captures in build/gate9/fixed/AsInstalled-images. Five cold starts measured 1.58, 1.24, 1.27, 1.27 and 1.26 seconds. The Apple test payment card was dismissed without a transaction. Restore showed “No purchases found.”
- iOS debug Firebase lines for paywall_view, in_app_purchase, task_complete, rating_prompt and share are in build/gate9/smoke/ready-events.log. An earlier run hit a late rating sheet and separate StoreKit setup attempts failed before preinstalling the simulator app. The successful run used a local StoreKit customer. Android task_complete, rating_prompt and share evidence below is historical. Android live pricing, ad delivery and purchase events remain outside the proof. SDK loopback URL strings remain in both binaries. No sample Google IDs, staging URLs or RevenueCat secret/test keys matched the package scan.
- On 2926f1e the SE and Pro Max repeated screens, Settings and diamond tests at AX5. Previous local StoreKit ownership correctly hid the buy row in both initial Settings attempts. Resetting only simulator app storage restored the Free precondition. All six targeted tests then had passing results, with 42 captures inspected across both states. The offline Retry range was 1.357–1.705 seconds. See store/review/build9/ios-ax5/2926f1e.json. Denied permissions were tested together.
- ReviewTour passed with 37 captures. Inspected eight frames of the trimmed 215.1-second physical video, including the Apple sandbox payment card. The recording contains the sandbox account label and is kept locally. Both test runs used the installed Release app with a standalone XCTest runner. The runner was removed. All Evade simulators and the emulator were shut down. Independent gate review is pending.
- ReviewTour `build/gate9/fixed/ReviewTour.mp4` SHA-256 `02106e5d3b300aaa72b471a45362d76cdc81534a8173fee39e0c4e60965f91da`
- IPA `build/gate9/fixed/export/Evade.ipa` SHA-256 `060bf471a419db4aced298538a3cb506a0c48601a107cceea51e50825a7d7588`
- AAB `build/android-1.0.0-build9/evade-release.aab` SHA-256 `e1f799ba156e97f0e7bdca831e848ef28d4b7325660e2f290c6e88368ab35ad3`

---

# Evade 1.0.0 (8): launch finishing evidence, 2026-12-11

This section supersedes historical delivery entries below. This is a local implementation and evidence run, not a submission PASS. No push, upload, store-console change, Remote Config change, RevenueCat change or site change was performed. Runtime source: bc395a3. Apple sign-in remains hidden. Evade has only Remove Ads and consumable diamond packs; it has no Pro subscription or trial.

## Changes and checks

- Compact Remove Ads sheet: fixed inline header and Close, reduced spacing, store-provided price and purchase action. One sale badge uses the existing shared TypeScript flag path on both platforms. Defaults are empty/0/empty/yearly; this app targets removeads. Strict calendar-date validation, inclusive final local day and product filtering have five passing cases. Winter sale values were injected only in a local StoreKit UI test. No store prices or remote settings were changed.
- Removed obsolete purchase-plan language, old help/locale terminology and stale release debug-menu unlocking. Gameplay duration constants use TTL. The only remaining matching SDK spellings are XCTest attachment retention and generated test-plan API fields; these are not product copy.
- Fixed feedback access, bounded and scrollable tracking/feedback sheets, flexible shop cards/tabs, store retry after failed offerings, locked-label contrast (4.35 to 5.30), single-line fitting display titles and large-text menu decoration overlap.
- Fixed a real development input failure: touch worklets captured the complete presentation context and froze engine refs. They now capture only shared positions. A Babel worklet-compilation regression verifies this boundary.
- Added verified StoreKit 2 transaction logging through the native Firebase Analytics API. Kept production Android AdMob IDs and removed the SDK sample-ID catalog from the shipped JS dependency path. Release debug-screen imports are guarded by __DEV__.
- npm run check and npm test: passed, 103 tests, zero failures/skips. Full-history gitleaks passed with two precise public Firebase mobile-configuration fingerprints allowed; no private key exception.
- Full Maestro passes before the final accessibility-only correction: iPhone simulator 7/7, iPad simulator 7/7, Samsung 7/7. Logs: build/launch-final/maestro-iphone-filtered.log, maestro-ipad-loopback.log and device/maestro.log. Later settled reruns are recorded below.

## Final verification update

- Runtime source bc395a3. The last change fixes a screenshot-discovered maximum-text paywall failure. The title stays on one line; a full-frame purchase-button assertion passes on the iPhone SE at AX5, including the injected sale badge. Exported screenshot looked at: store/screenshots/1.0.0/review/paywall-sale-injected-large-text.png. Native buy/restore/cancel/failure case: storekit-paywall-fit-fresh.xcresult. Normal-text variant B also passed: storekit-paywall-normal-final.xcresult; its final screenshot is store/iap-review.png and review/paywall-normal.png.
- One rerun without resetting the isolated simulator's previously purchased customer failed its free-product precondition. A fresh local simulator customer with tutorial completion seeded passed. Failed attempts remain in build/launch-final/storekit-paywall-fit.xcresult and are not counted as passing.
- Full eight-flow runs at 00ad1ba passed on iPhone (4m24s), iPad (4m11s) and Samsung (8m15s): maestro-iphone-final00ad.log, maestro-ipad-final00ad.log and device-final00ad/maestro.log. The final header-only change has targeted native purchase/visibility coverage and fresh six-image capture flows on both simulator classes and Samsung. A further full eight-flow rerun after that last header change was not performed.
- Final Samsung runtime bc395a3 is installed over the owner's existing certificate, without uninstall or data clearing. Best 21 and balance 0 remain. Exact installed APK hash, read-back version 1.0.0 (8), target 36 and five cold starts are in device-bc395a3/proof.json. Android Activity TotalTime values are 336, 370, 338, 358 and 357 ms; usable-menu screenshots taken three seconds after each launch were all looked at. This is system launch timing plus visual evidence, not a separately instrumented JS-ready timer. Crash buffer is empty and filtered logcat has no app ANR/FATAL entry. The device copy uses the existing AndroidDebug certificate solely to retain owner data; the AAB uses the permanent upload certificate.
- An initial post-capture verifier checked for Best while still on Settings, so it failed before reading progress. Its failed navigation-check-attempt.json is retained. Returning to Menu allowed the final hash/version/progress/cold-start proof to complete.
- Final store images: six each for iPhone 6.9-inch, iPad 13-inch and Samsung; all 18 were opened and looked at, plus both final review paywalls. Both iOS sets pass asc dimension validation with zero errors/warnings. The Samsung status bar has no notification clutter; its live clock is not normalized by Samsung's demo-mode implementation. Android tablet captures remain missing after three independent emulator/GPU attempts.
- Existing app icon, Android adaptive icon, splash icon and favicon remain configured in app.json. No preview video is required. Physical AsInstalled and ReviewTour remain blocked; simulator/fixture screenshots are not substituted for physical proof.

## Physical review boundary

AsInstalled now retains every screen and sheet, including menu, instructions and topic help, play, game over, Game Center result, shop, diamond purchase/loading and help, Remove Ads/restore, account controls/help, Settings/About, tracking explanation, feedback and all tutorial pages. It launches without UI-test app flags. ReviewTour waits 45 seconds on payment UI.

Physical AsInstalled screenshots exported/looked at: **0**. After waiting for the shared iPhone lock, Xcode could not find destination 00008150-00162C1E3E61401C; later the factory ReviewTour reported the phone Connecting. The exact factory recording command was run; it produced no recording, so eight frames cannot be inspected. CoreDevice final installation and runner removal both timed out. Logs: asinstalled.log, review-video-attempt.log and iphone-bc395a3/proof.json (final exact-runtime install and both runner removals timed out). Lock was released. No claim of final iPhone installation, runner removal or physical Game Center/payment evidence is made.

## Gate evidence: 15–21

15. BLOCKED overall. Final Samsung Release five cold starts: Activity TotalTime 336–370 ms, menu visible in all five three-second screenshots, Best 21/balance 0 unchanged; zero app crash/ANR entries. device-bc395a3/proof.json, device-bc395a3/logcat.log and device-bc395a3/crash-buffer.log; all five screenshots looked at. Physical iPhone destination/connection failure prevents cold-start and crash-log proof.
16. PARTIAL. Signed archives unpacked and scanned: no Google sample ID, RevenueCat secret/test key or staging URL. SDK diagnostic localhost URLs remain in RN/native dependencies, so the literal gate is not clean. No configured app endpoint uses localhost. Encryption declaration is false; Android target 36. Release bundle removes the debug screen; source and packaging checks retained. Distribution IPA export is blocked because no Apple Distribution private key exists for KQU2J94F2F; a development-signed Release IPA is retained, not presented as upload-ready.
17. PARTIAL. StoreKit local buy/restore, cancellation and failed-purchase state test passed in storekit-states.xcresult; shard recovery and paywall B passed in storekit-retry.xcresult. Injected cancellation maps to a dismissible StoreKit store-problem state, does not grant, and allows retry. Local fixture prices are actual StoreKit-returned prices, not proof of live storefront configuration. Android offerings are unavailable; physical iPhone price evidence is blocked. No subscription renewal terms apply.
18. PARTIAL. Real Release Samsung network-off pass and a second pass with network off plus microphone/read-storage/write-storage denied both passed, with Best 21 retained. Eleven denied-state screenshots were opened and looked at; structured denial/restoration-command evidence is committed in store/review/negative-paths/android-offline-denied/. The price-loading error provides Close and a clear reconnect/reopen instruction. Original permission grants, Wi-Fi and mobile data restoration commands succeeded and a separate readback verified all three grants restored plus Wi-Fi/mobile data on. Installed version was read back again as 1.0.0 (8). No UI-test launch arguments were used. Failing IAP transport unit tests cover retry/no unverified grants. The full iOS and every-size/every-sheet denial matrix remains incomplete; these are scoped Samsung results, not an overall gate PASS.
19. PARTIAL. Maximum Dynamic Type on iPhone SE exposed title wrapping and decoration overlap; both were fixed. Contrast calculations are in contrast.json (minimum normal text 5.14, locked muted 5.30). Shared icon controls have accessible labels. Complete smallest/largest screen-and-sheet matrix on both platforms remains unproved.
20. PARTIAL. 37 valid privacy manifests, no invalid manifests in the signed IPA. store/privacy-label.md documents Firebase Analytics/Remote Config/Auth/Firestore, RevenueCat, GMA/UMP, optional Google profile, purchases and game progress. Privacy/support/terms return 200; Terms does not name Evade. Site changes are outside authorization. Console privacy/Data safety submissions were not changed.
21. PARTIAL. Local listing field lengths validated, canonical name and hidden Apple sign-in claim corrected. No trial or subscription promised. Actual live storefront price agreement remains unverified because store/RevenueCat changes are forbidden and Android catalog is unavailable.

## Analytics actually observed

Native Firebase logging was read, not merely JS dispatch calls. iOS used -FIRDebugEnabled and local StoreKit on the isolated simulator; Android used the debug APK on Samsung with native FA/FA-SVC verbose logging. iOS testFirebaseDebugEvents passed (analytics-ios-complete.xcresult).

iOS: paywall_view, in_app_purchase, task_complete, rating_prompt, share.

- `paywall_view`: `2026-12-11 23:03:40.135 Db Evade[12580:24834b8] [com.google.firebase.analytics:[FirebaseAnalytics]] 12.10.0 - [FirebaseAnalytics][I-ACS023051] Logging event: origin, name, params: app, paywall_view, {` (build/launch-final/ios-analytics-complete-runtime.log).
- `in_app_purchase`: `2026-12-11 23:03:41.539 Db Evade[12580:2483a5a] [com.google.firebase.analytics:[FirebaseAnalytics]] 12.10.0 - [FirebaseAnalytics][I-ACS023051] Logging event: origin, name, params: auto, in_app_purchase (_iap), {` (build/launch-final/ios-analytics-complete-runtime.log).
- `task_complete`: `2026-12-11 23:03:43.851 Db Evade[12580:2483a5a] [com.google.firebase.analytics:[FirebaseAnalytics]] 12.10.0 - [FirebaseAnalytics][I-ACS023051] Logging event: origin, name, params: app, task_complete, {` (build/launch-final/ios-analytics-complete-runtime.log).
- `rating_prompt`: `2026-12-11 23:03:43.859 Db Evade[12580:2483a5a] [com.google.firebase.analytics:[FirebaseAnalytics]] 12.10.0 - [FirebaseAnalytics][I-ACS023051] Logging event: origin, name, params: app, rating_prompt, {` (build/launch-final/ios-analytics-complete-runtime.log).
- `share`: `2026-12-11 23:03:49.973 Db Evade[12580:24834b1] [com.google.firebase.analytics:[FirebaseAnalytics]] 12.10.0 - [FirebaseAnalytics][I-ACS023051] Logging event: origin, name, params: app, share, {` (build/launch-final/ios-analytics-complete-runtime.log).

Android: task_complete, rating_prompt, share.

- `task_complete`: `12-11 22:59:27.289  3892 32627 V FA-SVC  : Logging event: origin=app,name=task_complete,params=Bundle[{ga_event_origin(_o)=app, ga_screen_class(_sc)=Play, ga_screen_id(_si)=-6676492516129518364, ga_screen(_sn)=Play, task=run}]` (build/launch-final/android-debug4/analytics-logcat.log).
- `rating_prompt`: `12-11 22:59:28.013  3892 32627 V FA-SVC  : Logging event: origin=app,name=rating_prompt,params=Bundle[{ga_event_origin(_o)=app, ga_screen_class(_sc)=Play, ga_screen_id(_si)=-6676492516129518364, ga_screen(_sn)=Play}]` (build/launch-final/android-debug4/analytics-logcat.log).
- `share`: `12-11 22:59:34.287  3892 32627 V FA-SVC  : Logging event: origin=app,name=share,params=Bundle[{method=share_sheet, ga_event_origin(_o)=app, ga_screen_class(_sc)=Play, ga_screen_id(_si)=-6676492516129518364, ga_screen(_sn)=Play, content_type=score}]` (build/launch-final/android-debug4/analytics-logcat.log).

`rewarded_unlock` was not observed on either platform. Android paywall_view/in_app_purchase were not observed because store offerings did not load. Native rewarded completion requires an actual completed ad; no synthetic event was emitted to manufacture proof.

## Screenshots and artifacts

- Development-signed Release IPA: build/launch-final/development/Evade.ipa; SHA256 `254a886310cc52f9d46704dc6eff7fcd445da4240ca0360a2a89da45f9d3b881`.
- Upload-signed AAB: build/android-1.0.0-build8/evade-release.aab; SHA256 `54ebdd02a9fe9ae485e47f35d23071d8c84eb12fa95c79398b61fe7b1b4d8bac`.
- Final unpacked scans: ipa-final-proof.json and aab-final-proof.json. Both embedded bundles contain bc395a3.


Current screenshots and sha256 inventories are recorded in store/screenshots/1.0.0/manifest.json and store/release-status.json. The review paywall image uses injected Winter sale flags, 33%, January 31 2027, product removeads, while the actual StoreKit fixture price remains unchanged. Store pictures use genuine owner Best 21 history copied only into isolated simulators; no invented progress or owner-phone data reset.

Android tablet AVD failed three times in the emulator/GPU runtime (tablet-emulator.log, tablet-emulator-retry.log and tablet-emulator-host.log). No Android-tablet screenshots or complete tablet pass is claimed. No preview video was made, as requested; the separately required physical ReviewTour is blocked as stated above.

---
Historical delivery entries follow; their versions and deployment claims are not current launch proof.

# Optional accounts and tablets — 1.2.0 (7), December 11, 2026

Branch `feat/1.2.0` starts at `3c278a9`. Runtime source is `a5f88b0`; later commits contain verification tools and evidence. No push, store upload, submission, backend deployment or site deployment was performed. Historical releases below are superseded by this section.

Accounts remain optional in Settings. Native iOS offers Apple and Google; Android offers Google. An Apple account can link Google on iPhone. Firebase Auth uses `lior-apps`; Firestore records are confined to `users/{uid}/evade/state/records/{encoded-id}`. RevenueCat follows the UID with `logIn(uid)` and returns to anonymous use with `logOut()`. Deletion reauthenticates, stops and drains sync, deletes Evade records, revokes Apple authorization when relevant, deletes Auth and logs out purchases; device progress stays. The confirmation is reachable without a real sign-in through an isolated UITest fixture, which does not authenticate or delete anything.

The merge uses the pinned JavaScript implementation of `app-kit::sync`, with its example cases, tombstone boundaries, UTF-8 ordering and 500 seeded convergence/property cases ported. Hermes has no built-in WebAssembly runtime and this Expo app has no Rust/UniFFI build pipeline; no speculative Rust bridge was introduced. Shards are derived from unique immutable grants, earnings and spends. Purchase transaction IDs deduplicate across devices and restores. Existing anonymous purchase grants are reconciled with history and migration offsets before sync; unresolved history pauses cloud sync. Settings, scores, cosmetic ownership and equipment share the durable ledger snapshot. Tombstones remain for offline devices. Fresh defaults use timestamp zero, retained scores are immutable, and known future-clock ownership tombstones cannot erase a new purchase. Failed writes remain retryable.

The measured safe-area play field caps at 720 by 960 points and preserves engine state when resized. Menus use bounded columns and a landscape split layout; the shop gains five columns on wide screens. iPad supports resizable windows, both device families and all four orientations. Android layouts follow window dimensions. Native keyboard arrows/WASD and controller stick/direction-pad input move; Space/Enter/A starts, Escape/B ends. Disconnect and background transitions clear held input. Menus expose focus and pointer hover. Longer explanations are behind accessible (?) sheets. Privacy manifests, store worksheets and local support/privacy pages describe optional accounts and synced content. Hosted pages and store questionnaires were not published, as instructed.

Apple capability `APPLE_ID_AUTH` was enabled for the existing App ID with authenticated `asc`; no console was used. Google and Apple Firebase providers were read back as enabled. Both Android debug and upload SHA-1 fingerprints were registered and read back using the Firebase CLI. No Firestore rules, account data or backend were deployed.

**Release blocker:** Firebase's Apple provider has no code-flow team/key configuration. The app calls the supported Firebase Apple-token revocation API, but revocation cannot complete with that missing configuration. No private key was generated, entered or printed: this run expressly forbids entering one. Apple-linked deletion also requires an iPhone to obtain a fresh Apple authorization code, because the contract excludes Apple sign-in on Android. See `build/apple-revocation-readiness.json` and [Firebase's Apple setup/deletion documentation](https://firebase.google.com/docs/auth/ios/apple). Real provider consent and authenticated cross-device sync require a human pass per provider/device; the automated account tests use SDK fakes and confirmation fixtures. No physical controller is attached. Real Play purchases are unavailable under the existing product configuration; no store configuration was changed.

Verification: Biome, strict TypeScript and Knip pass. Unit tests: 95 passed, zero failures/skips. There is no backend test suite; eight Firestore adapter fake tests are included in the 95. Web export passed. Final Maestro: iPhone 7/7 in 3m08s, iPad 7/7 in 3m21s, Samsung 7/7 in 6m12s, small tablet 7/7 in 2m05s at 130% font size, large tablet 7/7 in 2m49s. All five cases include the cold support link and Back to Main Menu. Its missing initial route was reproduced on both platforms and fixed in the shared navigation configuration. Supplemental captures cover Debug and Diamonds, reset debug flags, and show all four rotations. Every changed screen was inspected on phone and tablet; current assets are indexed in `store/listing.en-US.json`. Detailed result paths are in `store/release-status.json`.

Native Android input was exercised through the real view/event bridge: Enter started, right arrow moved the player 59.79 pixels, and injected gamepad A/B started and ended a run within 1.077 seconds. This is synthetic input. No physical controller is attached. Evidence: `build/native-input-1.2.0/proof.json`. The input and screen implementations are unchanged by the final routing fix. Final source maps match all 77 Android app source files and all 76 iOS files for both simulator and device. Evidence: `build/bundled-source-proof-1.2.0.json`.

Samsung was upgraded from 1.1.1 (6) to 1.2.0 (7), then refreshed in place with the final routing fix. BEST 21 and balance 0 remained unchanged. The installed final APK hash matches the release copy signed with the device's existing certificate. No app uninstall or data clear occurred. The final lock was held for 430.93 seconds and released; normal launch was restored. There are zero Evade crash-buffer blocks. `build/android-1.2.0-build7/device/upgrade-proof.json` records the original version upgrade; `final-device/upgrade-proof.json` records the final exact-APK check. Emulator GPU/System UI failures were retained in the logs and replaced by clean passing runs on the owned `am-evade-tablet`. No unrelated emulator or simulator was changed.

The IPA passed strict deep codesign and App Store distribution-profile checks. The app and profile contain the Apple entitlement. Device families [1, 2], all four orientations including the iPad variant, and indirect input were checked. All 37 PrivacyInfo.xcprivacy files passed the local ITMS-91064 tracking/domain consistency check; zero invalid files. This is local validation. No Apple submission was made. The AAB passed strict JAR signature verification with the existing upload certificate; APK signing and alignment were verified.

- IPA: `/Users/liorpollak/Web/apps/evade/build/ios-1.2.0-build7/app-store/evade.ipa`. SHA-256 `32e45e8526c21820334c305a5cec9c3a7898f60c6709d346512e58831b5ed660`.
- AAB: `/Users/liorpollak/Web/apps/evade/build/android-1.2.0-build7/evade-release.aab`. SHA-256 `bde706cdf9dfa8272146d87120c5fd3ade1bb1fcf0bbece87216b8d9f714f606`.
- APK: `/Users/liorpollak/Web/apps/evade/build/android-1.2.0-build7/evade-release.apk`. SHA-256 `096febbbf1e40aa09e998def77b62c9c1471dd0f1f8df289c719f0a44a81ab8f`.
- Samsung release copy: `/Users/liorpollak/Web/apps/evade/build/android-1.2.0-build7/final-device/evade-device.apk`. SHA-256 `c00211323d06c55b015f005510a1c10961a2f649dd11c4d014f960662a677772`.

Debug SHA-1: `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`. Upload SHA-1: `0D:82:74:40:3F:F8:F8:AA:D4:59:60:9F:42:0E:C7:7D:43:17:1A:E1`. Both were registered and read back in Firebase. Fingerprints are public; no signing password or private key was displayed.

---

# RevenueCat migration — 1.1.1 (6), December 11, 2026

Runtime source: `ffa2f03` on `feat/shared-analytics-remote-config`. No push, store upload or submission. This section supersedes the legacy purchase/backend instructions below.

RevenueCat 11.1.1 replaces expo-iap on both platforms. SDK 12.1.0 requires the newer SPM/Expo workflow; RevenueCat's current installation guide explicitly directs CocoaPods apps to SDK 11. Anonymous configuration uses public per-platform keys. Only known packages with matching product IDs and store prices appear. Remove Ads follows the active entitlement on launch, purchase, restore and customer-info updates. Restore stays visible and reports its result. Shard transaction IDs and balances persist atomically in the existing commerce snapshot, with launch/update reconciliation. Existing progress is preserved; retired wallet credentials are removed.

Deleted backend/ completely: receipt verification, wallet/ack routes, D1 schema, provider credentials/env definitions, tests and deployment config. Deleted the Pages purchase API wrapper and deployment config under web-deploy/. No backend feature remains in use. No remote hosting or database resources were modified. Both platforms now use the com.liorpolak.evade product IDs. Analytics retains iap_initiated and iap_completed with actual shards_granted.

Privacy source, App Privacy worksheet, Android data safety notes and the app's privacy paragraph now disclose RevenueCat purchase history under an anonymous ID, not linked or tracked, for app functionality and analytics. A finalization plugin copies the reviewed app manifest after Expo's lossy merge. A separate plugin applies the documented Xcode 27 CocoaPods target fix. Repeated prebuild/pod installation preserved the exact reviewed manifest.

Verification: lint, strict TypeScript and Knip passed. Unit tests: 60 passed, zero failed or skipped. iOS Release Maestro: 4/4 passed in 1m09s. RevenueCat returned remove_ads $2.99, shards_100 $0.99, shards_500 $3.99, shards_1500 $9.99 without configuration errors; see build/rc-simulator-runtime.log. Native StoreKit test: 1/1 passed in 22.546s, with the real RevenueCat SDK and tests/ios/Evade.storekit. Balance went 0 → 100 on purchase, stayed 100 after restart, then reached 200 after a second payment made while the app was closed. Result: build/rc-storekit-run.xcresult. The separate paywall variant B/run test also passed (1/1, 24.959s), with a fresh inspected store/iap-review.png and store/screenshots/paywall-variant-b.png; result build/rc-paywall-b.xcresult. Total selected native UI tests: 2 passed, zero failed. All four iOS Maestro captures were inspected. The unit tests independently prove duplicate history grants once, first-seen-on-next-launch delivery, failed persistence retry, existing cosmetics migration and removal of old wallet data.

Samsung R9ZL50GXW9W: 4/4 Maestro flows passed in 2m17s on the Release build. The original project signing certificate matched the freshly pulled installed APK (SHA-256 fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c). A separate release copy was signed with that key and installed with adb install -r; no uninstall or data clear. BEST 21 and diamonds 0 were unchanged across the upgrade. Installed versionName 1.1.1 / versionCode 6 was verified. Device APK: build/android-1.1.1-build6/device/evade-device.apk, SHA-256 ace21d758010c5174366a2c531a30e92b696760e5449cf426c37f48b87551041. The shared lock was acquired and released using mkdir/rmdir. Progress, certificate and install proof: build/android-1.1.1-build6/device/upgrade-proof.json. The crash buffer is empty. The SDK reported the expected ConfigurationError: “there are no Play Store products registered in the RevenueCat dashboard for your offerings.” Settings hides Remove Ads and keeps Restore visible; the paywall test took its unavailable-products branch. Logs: build/android-1.1.1-build6/device/logcat.log and maestro.log. No fatal exception, signal or ANR was found.

Signed release artifacts use existing signing credentials. The IPA signature and App Store distribution profile passed verification. All 23 PrivacyInfo.xcprivacy files passed; zero invalid tracking/domain pairs. The app's own manifest has neither tracking root key and Purchase History is not linked. No ExpoIap/openiap file remains in the IPA. AAB strict JAR signature and APK certificate verification passed against the existing upload certificate; native SDK/AGP build warnings were nonfatal.

- IPA: `/Users/liorpollak/Web/apps/evade/build/ios-1.1.1-build6/app-store/evade.ipa`. SHA-256 `7832263c1c7e1f432b48e78aa5e9fef4fcffe8391b4f35a08724be96f78e6d46`.
- AAB: `/Users/liorpollak/Web/apps/evade/build/android-1.1.1-build6/evade-release.aab`. SHA-256 `797e276b4d2257739d6f30e244ebedbe8eb014f367c63bc8b02f788ed2c40c5c`.
- APK: `/Users/liorpollak/Web/apps/evade/build/android-1.1.1-build6/evade-release.apk`. SHA-256 `63fa2535107061842a4bee520bbdc1442ea8e1e825ceafe4c58360100fafc910`.

IPA manifest/profile proof: build/ios-1.1.1-build6/ipa-verification.json. Native logs and evidence remain in ignored build/. The APK/AAB carry versionName 1.1.1 and versionCode 6; the IPA carries 1.1.1 build 6. No real-store purchase was tested: this iOS run used local StoreKit transactions, and Play has no Evade products. Store privacy questionnaires and hosted privacy text were prepared locally only. Production ads remain gated by existing ad/consent configuration.

---

# Evade 1.1.1 (4) — local release preparation, 2026-12-11

Branch `feat/shared-analytics-remote-config` was cut from `feat/diamonds-tutorial-analytics`. The owner reports 1.1.0 (3) is in App Review. This work did not access App Store Connect, upload, publish Remote Config, deploy the backend, push, or change the reviewed build.

Firebase iOS and Android configuration now use `lior-apps`; both files match `com.liorpolak.evade`, and read-only `firebase apps:list --project lior-apps` confirmed both active registrations. Firebase is used for Analytics and Remote Config. PostHog is no longer an active analytics provider. No Firebase authentication/database was added.

`src/config/flags.ts` owns the shared keys, in-app defaults, input validation, launch activation, background fetch and real-time updates. Defaults match the shared template's `app_evade` conditions as read during this task: first ad after 3 completed runs, session 2 or later, 90-second interval, 8/day. Session count and UTC daily impression budget persist across launches; a continued death does not count as another completed run. The remote clamps retain a 60-second floor and 8/day ceiling. A read-only Firebase CLI fetch returned an empty published template; offline defaults are sufficient. No remote publication was performed.

Overrides: iOS launch arguments `-rc.paywall_variant b`, `-rc.ads_interstitial_after_tasks 3`, etc. (React Native Settings exposes UserDefaults); `setFlagOverrides` supports automated tests and development tools on both platforms. `-uitest YES` skips consent/ads, custom analytics and Remote Config networking. No new `ff_` keys. Banner and default subscription-plan keys are retained for shared-schema compatibility; Evade has no supplied banner unit or subscription products. Its existing Remove Ads purchase keeps its actual StoreKit price. Layout A emphasizes the permanent benefit; B emphasizes price and moves purchase ahead of the description. Both provide restore, close, Terms and Privacy. Automatic paywall defaults to off.

Shared analytics: `task_complete` (`task=run`) once per finalized run; `paywall_view` (`source`, `variant`); `rewarded_unlock` (`feature`) after the reward is earned, the ad closes and the benefit is granted; `share` (`method=share_sheet`, `content_type=score`); `rating_prompt` with no parameters; `plan=free|removeads` follows entitlements. Useful detailed run/tutorial/cosmetic/ad-funnel events remain. Duplicate shop-view and rewarded-completion emissions were removed. Rating uses StoreReview after the shared threshold, once per installation; Apple controls whether the request actually displays a dialog. Screens use the existing React Navigation screen tracking with native automatic screen reporting disabled.

Production iOS AdMob app/interstitial/rewarded IDs come from the supplied `google/ids.json`. Debug builds use Google's platform-specific test IDs. Android production ad units remain disabled because the supplied IDs identify only the iOS app/units. Interstitials are preloaded and presented only after final run completion, with input blocked until dismissal; impressions count only on OPENED, once. Rewarded continues pause the run; diamond rewards stay in the existing secondary balance sheet. UMP completes before ATT, then the ads SDK initializes; denial/errors/ownership/disposal are covered by regressions. Privacy choices remain in Settings.

**ATT is now present:** the final app contains `NSUserTrackingUsageDescription`. App Privacy answers must change for this update. `store/privacy-label.md` records SDK disclosure answers and Remote Config installation identifiers; `site/privacy-section.html` is a prepared local privacy paragraph, not published. App and dependency privacy manifests are packaged.

## Reproduce the native build

```sh
npm run check
npm test
npm --prefix backend run check
node --test web-deploy/*.test.mjs
npx expo prebuild --platform ios --clean --no-install
(cd ios && pod install)
xcodebuild -workspace ios/evade.xcworkspace -scheme evade -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' -derivedDataPath build/ios-1.1.1-build4/DerivedData -archivePath build/ios-1.1.1-build4/Evade.xcarchive DEVELOPMENT_TEAM=KQU2J94F2F CODE_SIGN_STYLE=Automatic IPHONEOS_DEPLOYMENT_TARGET=15.1 archive
xcodebuild -exportArchive -archivePath build/ios-1.1.1-build4/Evade.xcarchive -exportPath build/ios-1.1.1-build4/export-final -exportOptionsPlist store/ios-ExportOptions.plist
```

CocoaPods initially hit a sandbox HTTP 403 for Hermes; rerunning with network access succeeded (118 pods). Native SDK privacy manifests are supplied by CocoaPods. Expo's static frameworks configuration includes RNFBApp, RNFBAnalytics and RNFBRemoteConfig. The existing iOS 27 scene plugin is preserved.

Native smoke tests use `tests/ios/Evade.storekit`, a local-only product fixture. After prebuild/pods, run `scripts/prepare-ios-smoke.rb` with the CocoaPods Ruby environment to add a generated `EvadeSmoke` target/scheme; then `xcodebuild test -workspace ios/evade.xcworkspace -scheme EvadeSmoke -configuration Release -destination 'id=<isolated simulator UDID>' -parallel-testing-enabled NO IPHONEOS_DEPLOYMENT_TARGET=15.1 ONLY_ACTIVE_ARCH=YES`. The fixture price is never hard-coded in app UI. Opt into the separate live ad check with `TEST_RUNNER_EVADE_LIVE_AD_SMOKE=1`; UMP must be configured in the AdMob account first.

Final verification/artifact details follow in `store/release-status.json`; logs, archive, exports, source manifest and device evidence are under `build/ios-1.1.1-build4/`.

## Final results for 1.1.1 (4)

- `npm run check`: passed, no lint warnings. App tests: **63 passed, 0 failed**. Backend tests: **21 passed, 0 failed**. Pages routing: **1 passed, 0 failed**. iOS and web production JavaScript exports passed.
- Native deterministic suite: **1 passed, 1 opt-in test skipped, 0 failed** (`Smoke-final.xcresult`). It exercises hold/drag/release through a finished run, share control, menu/settings, the actual StoreKit fixture price, variant B launch override and dismissal. `store/screenshots/paywall-variant-b.png` and `store/iap-review.png` were exported from the passing test and visually inspected. They use a local StoreKit fixture price, not a quote from the production store.
- A separate live rewarded-ad UI attempt **failed (1 timeout)**. An isolated native SDK diagnostic then established the exact external cause: **Google UMP domain `com.google.user_messaging_platform`, code 4**, “Failed to read publisher's account configuration; no form(s) configured for the input app ID.” Received ID: `ca-app-pub-4529248472834919~1152044884`. Evidence: `build/ios-1.1.1-build4/AdSmoke/production-consent.log`. SDK initialization is correctly blocked; no ad or reward was claimed. The diagnostic uses the production app ID and Google's sample rewarded unit. An AdMob account owner must configure and publish Evade's UMP message before ads can serve. No AdMob account configuration was changed here.
- Signed archive and App Store export passed with team **KQU2J94F2F**. Final IPA: `build/ios-1.1.1-build4/app-store/evade.ipa`, **21,027,036 bytes**, SHA256 **`7edcf73455cf18601359c3133580cf2862b516741e70a75630ca946499ce646c`**. Strict deep signature verification passed; signer is **Apple Distribution: Lior Pollak (KQU2J94F2F)**. The distribution profile has no device list and disallows debugging. Embedded bundle/version/build, Firebase project/configuration, production AdMob app and unit IDs, ATT description and 22 privacy manifests were checked. The source manifest matches final runtime inputs and the archive bundle postdates the source edits.
- The final **development-signed Release archive app** installed and launched successfully on paired iPhone `00008150-00162C1E3E61401C`, taking and releasing the shared app-machine device lock. Evidence: `device-install-current.log`, `device-launch-current.log`, `device-launch-current.json`. This is install/launch evidence for the Release source, not a claim of installing the App Store distribution IPA or completing live ad/purchase flows. The isolated simulator was shut down after testing.
- Remaining account action: configure/publish the AdMob UMP message, and update App Privacy for ATT/advertising/Remote Config from `store/privacy-label.md` when the owner prepares the next submission. Consumable provider credentials and real paid transactions remain outside this update; their unavailable buttons stay hidden. No App Store Connect access, upload, backend deployment, Remote Config publication or push occurred.

## Historical delivery evidence


Branch: codex/evade-delivery. Base: 7060ff4. Worktree: .worktrees/delivery.

Native managed worktree tool failed because its host cwd is not a Git repository; used repository-local Git worktree fallback. No other project modified.

Store/device work is owned by parent. No store mutation, publishing, device installation or launch performed here.

## Checks and blockers

Pending baseline installation and checks. Store product registration, receipt verification credentials, production ad units, game services configuration, and physical-device proof remain unverified.

## Implementation and verification (2026-12-04)

- Installed dependencies with `npm ci` (sandbox registry block resolved through authorized escalation). Baseline `npm run check` passed.
- Web export initially failed native Google Ads imports. Platform `.web.ts` managers now exclude native billing/ads SDKs and return unavailable. Removed timed fake web ads and their modal/event bus.
- Production export initially had raw Zustand `import.meta` and blanked in browser. Metro now resolves only `zustand/middleware` to its published CommonJS entry, preserving other package exports. A broad package-exports workaround was discarded.
- Web menu also crashed subscribing to unavailable accelerometer. Decorative parallax now stays neutral on web; native calibration is unchanged. Parent verified menu, first-play instructions, hold/drag gameplay and game over at 390x844 with no uncaught browser errors. Evidence: `/private/tmp/app-revival-proof/evade-web-menu.png`, `evade-web-gameover.png`.
- Purchases now use typed SDK APIs, platform request nesting, store event listeners, verified product/transaction matching and nonconsumable completion. iOS checks StoreKit verification and revocation. Android requires a trusted HTTPS verification endpoint (see `.env.example`). Pending, failed, mismatched or unverifiable transactions never grant. Restore matches `productId` and verifies the entitlement. App billing lifecycle no longer reconnects on every entitlement change. Existing player balances and saved entitlements preserved.
- Consumable shard sales disabled pending a durable server grant ledger. Earned shards and owned cosmetics remain intact. No Expo Go/mock purchase can grant entitlement.
- Native ads initialize their SDK, use platform-correct development test IDs, disable missing production units, grant rewarded ads only once and await close before reporting success. Missing web provider never earns rewards.
- Installed MIT `@tubinex/expo-game-services` 0.0.4 (Expo >=54 compatible) rather than implementing native GameKit/Play Games bridges. Settings provides native sign-in, high scores opens native leaderboard, signed-in sessions submit valid scores. Android requires its real numeric Play Games app ID; leaderboard submissions require the actual platform leaderboard ID. Game Center entitlement is generated. No fake login/remote leaderboard success claimed.
- Added ten regression tests covering billing, Android validation, cancellation, rewarded-close timing, leaderboard gates and browser sensors. `npm test`: 10 passed. `npm run check`: passed before final native build; rerun before commit.
- `npx expo prebuild --no-install`: passed. CocoaPods needed supported `expo-build-properties` static frameworks plus `forceStaticLinking` for RNFBApp/RNFBAnalytics. Xcode 27 requires `IPHONEOS_DEPLOYMENT_TARGET=15.1` override for older third-party resource pods.
- Android `assembleDebug`: passed. Standalone `assembleRelease -PreactNativeArchitectures=arm64-v8a`: passed in 1m10s; artifact `android/app/build/outputs/apk/release/app-release.apk` (~50MB). Release configuration currently uses the generated development signing key, not a store upload key. Parent owns Samsung install/test.
- Signed iPhone Release build SUCCEEDED with team KQU2J94F2F and automatic provisioning after supported static linking fix. Artifact `/private/tmp/evade-ios-build/Build/Products/Release-iphoneos/evade.app`. Parent owns installation/physical testing.
- `npm audit`: 40 findings (5 critical, 20 high, 14 moderate, 1 low). All five critical transitive dependencies advertise nonbreaking fixes; postcss needs separate compatibility review. No audit fix applied during native compilation.

## Native build commands

Android (from `android/`):

```sh
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ANDROID_HOME=/Users/liorpollak/Library/Android/sdk GRADLE_USER_HOME=/private/tmp/evade-gradle ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a --console=plain
```

iPhone (development signed, from worktree):

```sh
xcodebuild -workspace ios/evade.xcworkspace -scheme evade -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' -derivedDataPath /private/tmp/evade-ios-build DEVELOPMENT_TEAM=KQU2J94F2F CODE_SIGN_STYLE=Automatic IPHONEOS_DEPLOYMENT_TARGET=15.1 -allowProvisioningUpdates build
```

## Outstanding delivery gates

Actual store identities/SKUs, production ad identifiers and consent readiness, Play Games project+leaderboards, Game Center dashboard leaderboard, trusted Play Publisher credentials, real sandbox purchase/restore testing, Android upload signing, Apple distribution signing, dependency audit remediation, physical Samsung+iPhone proof, and eventual production approval. Parent owns store/ and physical testing; backend agent owns backend/. No publishing performed.

## Follow-up: physical proof, security patches, backend and iOS 27

- Implementation unit committed as `8829f9f`. Parent verified physical Samsung standalone release: hold/drag play reached game over, process remained alive. iPhone initially compiled but crashed immediately at runtime. Device `.ips` identifies `_UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`, not Firebase. iOS 27 requires UIScene for Xcode 27 binaries.
- Reused MIT `YesterdaysLemon/expo-ios-scene-lifecycle-plugin` source and license as a local config plugin because the published package peers require SDK56. Adapted its startup match to preserve Firebase's inserted initialization on SDK54. It creates the window from UIWindowScene and starts RN there, keeping AppDelegate.window and forwarding URL contexts. Fixture regression verifies startup, manifest and repeatability. Native rebuild/test remains required.
- `npm audit fix --ignore-scripts` applied compatible updates (including Expo54.0.30 ->54.0.38); total findings fell 40 ->19 and critical 5 ->0. Remaining 9 high/10 moderate include SDK/tooling issues and i18next major compatibility. This does not constitute a clean production audit. App checks and web export passed after patches; native artifacts must be rebuilt and retested.
- Backend implemented under `backend/` and deployed as isolated `evade-purchases` Worker. No existing Worker with that name was overwritten. No D1 was needed for idempotent permanent-entitlement verification. JOSE handles RS256 OAuth assertion signing; Google's API is authoritative for configured package/product/token and completed/unconsumed exact order. Five backend tests pass, including real RSA signature verification with mocked Google responses.
- Live `/health`: HTTP200 `{ok:true,service:"evade-purchases",verificationConfigured:false}`. Valid-shaped `/verify-purchase`: HTTP503 `{verified:false}`. Worker URL `https://evade-purchases.telepa.workers.dev`; version `0cc86345-9d91-4b55-876b-d6edb01b066e`. Google Play service-account secret is absent. No real purchase verification success claimed; Android app URL remains empty so it cannot charge while verification is unconfigured.
- Parent owns authenticated App Store Connect/store ownership work, store metadata and physical-device testing. No App Store or Play publishing performed here.

## Final implementation handoff

- `806045d`: compatible dependency patches plus iOS 27 scene lifecycle integration.
- `8c2d2e6`: isolated verification Worker, deployment config/tests and evidence.
- Post-patch iOS signed Release rebuild: **BUILD SUCCEEDED**. Latest artifact `/private/tmp/evade-ios-build/Build/Products/Release-iphoneos/evade.app`; parent must reinstall this newer scene-enabled build for physical retest. Earlier crash evidence applies to the preceding app binary.
- Post-patch Android arm64 standalone Release rebuild: **BUILD SUCCESSFUL in 1m35s**, 1030 tasks. Latest artifact `android/app/build/outputs/apk/release/app-release.apk`; parent must reinstall this updated dependency build to make final physical evidence exact.
- Latest `npm run check` passed. App tests: 11 passed. Backend tests: 5 passed. Web production export passed after compatible patches. Live deployed backend assertions verified HTTP200 health + `verificationConfigured:false` and HTTP503 `verified:false` for a valid-shaped test request.
- Backend remains intentionally unconfigured for real purchases. Native online leaderboard IDs and authenticated store purchase/restore proof remain missing. Existing saved local data was retained. No store publishing or cross-project data/configuration writes performed.

## Independent-review corrections (2026-12-04)

Three source-review findings reproduced with failing regressions, then corrected:

1. Native ads now run the SDK's `AdsConsent.gatherConsent()` before SDK initialization or ad loads, and continue only with `canRequestAds`. Denied/error tests prove zero initialization and zero loads. Native configuration sets delayed app measurement on both platforms; generated Info.plist/Android manifest were inspected and confirmed true.
2. IAP connection now queries current available purchases and iOS unfinished transactions after connecting, deduplicates transaction IDs, and sends them through the existing verified nonconsumable completion path. Eventless available/unfinished recovery and invalid-verification tests pass. This matches bundled OpenIAP behavior: its initialization stores unfinished transactions without emitting updates.
3. Reward-earned events only mark eligibility. The caller runs once after successful ad close; failed or unearned closes never grant. Regression checks prove zero callback calls while the ad is open, one after close and no duplicate application, preserving the continue shield's full duration after dismissal.

Verification: `npm run check` passed; app tests 16 passed; backend tests 5 passed; web export passed. Signed iPhone Release rebuild **BUILD SUCCEEDED** and Android standalone arm64 Release **BUILD SUCCESSFUL in 27s**. Artifact paths unchanged, binaries refreshed. No real ad/store sandbox transactions were available. Parent received final scoped independent review: all three fixes satisfied, no remaining must-fix findings. Reviewer checked source and did not rerun tests/native binaries; build/test proof above was produced by the implementation agent. Parent/release agent owns `store/` and `web-deploy/`; latest `dist/` frozen for web deployment.

## Claude-guided Hazard field UI (2026-12-04)

Applied the approved direction from the actual Claude critique at `/private/tmp/app-revival-proof/claude-ui-critique.txt`. Shared controls now use flat black/bone/yellow, square edges, one OFL Barlow Condensed Bold font, stable touch targets and no decorative glow/sun/halos. Main menu uses the actual three hazard shapes, a64px title, compact action row and bottom72px Play. Ambient drift respects reduced-motion settings. Game over dims the frozen field to40%, removes the duplicate HUD/panel and shows a120px score/best plus anchored Retry and accessible Menu control. Red outlines the actual killing hazard. Medium-shape rotation is now in its shared animated transform, so the live hazard and fatal outline both show the intended45-degree diamond. Collision math, retry delay, engine pacing, haptics, commerce, audio and owned cosmetic IDs/options/colors are preserved. Instructions reuse the actual enemy age-color calculation.

Replaced all four Expo template assets using `assets/hazard-mark.svg` and `scripts/render-assets.sh` (existing ImageMagick). Store icon1024x1024 is RGB/opaque; splash is opaque; favicon64x64. Android foreground1024x1024 is transparent and a pixel mask assertion confirms every visible pixel lies within the central312px-radius safe circle. Black adaptive/splash backgrounds configured. Renderer assertions passed; icon visually inspected. No AI-generated art or new packages used.

Validation: required check passed; existing16 app tests and5 backend tests passed. Real browser at360x640,390x844 and1280x900 verified44px secondary controls,72px Play/Retry safe bounds, menu/shop/settings/scores navigation, first-play tutorial, hold/drag gameplay, death and retry with no uncaught errors. A separate actual-collision run reached79 points, froze the field and verified/rendered the red fatal outline. Screenshots inspected: `evade-hazard-menu-360.png`, `evade-hazard-menu-390.png`, `evade-hazard-gameover.png`, `evade-hazard-fatal-outline.png`, `evade-hazard-shop.png`, `evade-hazard-settings.png`, `evade-hazard-instructions.png` under `/private/tmp/app-revival-proof/`.

Native regeneration passed after new assets. iPhone development-signed Release build **BUILD SUCCEEDED** at `/private/tmp/evade-ios-build/Build/Products/Release-iphoneos/evade.app`; Android standalone arm64 Release **BUILD SUCCESSFUL in27s** at `android/app/build/outputs/apk/release/app-release.apk`. Updated distribution archive **ARCHIVE SUCCEEDED** at `/private/tmp/evade-hazard-store-2026-12-04/Evade.xcarchive`. Release agent owns final IPA export/proof and publishing this frozen tested `dist/`. Parent owns physical-device testing; no devices operated here. Existing backend/store credential gates remain unchanged. No store upload performed here.

## Separate Google Play upload signer and AAB (2026-12-04)

Created a separate permanent Evade upload key at `/Users/liorpollak/Web/apps/evade/.local/android-upload.jks`, alias `evade-upload`, RSA2048, self-signed certificate validity10000days. Random passwords live only in mode600 `.local/android-upload.json`; the keystore is also mode600 inside mode700 `.local/`. No credentials or key material were printed or committed. Shared Git excludes guard `.local/` and `/build/` in main/all worktrees; tracked branch `.gitignore` includes both. Main checkout remains clean.

`scripts/build-android-upload.py` reuses existing credentials, refuses incomplete/invalid signing setups, passes passwords using environment references and standard AGP `android.injected.signing.*` environment properties, and leaves generated Gradle sources untouched. Its self-check validates required credentials, file modes, RSA strength, non-debug subject, AAB ZIP structure/integrity, strict JAR signature verification against the owned key, and exact DER certificate equality. No new dependency or Gradle framework added; settings survive Expo prebuild because signing overrides are supplied at build time.

First full-ABI `:app:bundleRelease`: **BUILD SUCCESSFUL in1m27s**. Repeat build: **BUILD SUCCESSFUL in15s**; key/config inode, modification timestamp and size stayed unchanged, proving reuse without overwrite. Both runs produced the same AAB SHA. `jarsigner -verify -strict` returned0 and `jar verified`; exact bundle certificate matched the permanent upload key and was not AndroidDebug. JDK also emitted POSIX-attribute/JarInputStream manifest-order warnings for AGP's AAB layout; logs retained, no Google Play validation inferred.

- Persistent artifact: `build/android-upload/app-release.aab` (also under generated `android/app/build/outputs/bundle/release/`).
- AAB SHA256: `d8a50cef040d8b461e5cb46af5cfb562e8fee195951e1dafc3d9cc43e92c9150`.
- Public signer certificate SHA256: `dbae72bf2f3631c81a31239f6ce8323994ac67c67efbb888d2dd9dc0ab9f4c14`.
- Public signing proof: main checkout `.local/android-upload-proof.json` (mode600, no secrets).
- Logs: `/private/tmp/evade-upload-aab-build.log`, `/private/tmp/evade-upload-aab-reuse.log`.
- Existing development APK retained unchanged: SHA256 `eec8bd96b193c6381702fbd67c65d9e3848603e94ec85e7636c516bbd64f6bd6`. Existing IPA/device evidence untouched.

Rebuild from this checkout with installed JDK21/Android SDK:

```sh
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ANDROID_HOME=/Users/liorpollak/Library/Android/sdk GRADLE_USER_HOME=/private/tmp/evade-gradle python3 scripts/build-android-upload.py
```

Required repository check passed. No device/UI/backend/cloud changes or Google Play upload performed. Google Play account authentication, app ownership, app-signing enrollment and store acceptance remain unverified.

## Hosting correction (2026-12-04)

Owner clarified: same personal Cloudflare account is acceptable, with separate game domains and resources. Removed `evade-game` and `evade-purchases` Workers from `telepa.workers.dev`. Replaced them with dedicated Pages project https://evade-game.pages.dev, serving the game and verification API. `/health` returned HTTP200 with verificationConfigured:false; removed host returned HTTP404. Existing signed app proof predates the requested music/shard-pack additions. Final artifacts will need rebuilding after those changes.


## Verified native consumable shards (2026-12-04)

Added the existing100/500/1500 packs to the native shop using actual localized store prices. Checkout requires native product metadata and a fresh configured-provider health response; missing provider credentials disable purchases. Products remain the existing platform SKU identifiers and still need actual store records/provider setup. No real charge or sandbox transaction is claimed.

The purchase manager binds checkout to a persisted random wallet capability, verifies the exact store transaction, writes balance plus grant ID in one serialized commerce snapshot, acknowledges durable delivery to the D1 ledger, then finishes/consumes through expo-iap. Startup and unfinished-event recovery reuse this path. Global unique receipt keys prevent cross-wallet replay; already-acknowledged grants never credit again. Google verifies package/product/token/order/account/state/quantity; Apple uses the official App Store Server Library with pinned official roots, server lookup, online signature checks, exact transaction and appAccountToken, consumable type and revocation checks.

Migrated earned shards and existing cosmetics into the same snapshot so shard spending and cosmetic ownership commit together. Reset scores/settings preserves the wallet, shard balance, grant history and cosmetics. Currency/cosmetics remain device scoped: clearing app data loses access, and finished consumables are not permanently restorable entitlements. D1 schema: `backend/schema.sql`, binding `PURCHASES_DB`. Backend deployment now uses dedicated Pages, with the former Worker deployment entry removed.

Validation: `npm run check` passed; all39 app tests and21 backend tests passed. Focused tests cover legacy migration, serialized writes, concurrent duplicate delivery, persistence/ack/finish failures, consumed-token replay, cross-wallet denial, exact verification, provider outages/config gates and atomic cosmetic spending. Provider signing tests use generated fixture keys; Apple negative tests exercise the real official verifier, while positive provider responses are mocked. Parent owns live Pages bundling/deployment, independent review, final native builds and store/provider configuration.

## Final music, purchase review and ad ownership checks (2026-12-04)

Settings now offers the original CC0 Level 1/2/3 recordings by Juhani Junkala. Selection persists; changing tracks unloads the old player, and mute/background interrupts pending playback. Nine audio regressions and real browser playback/switch/mute/reload/visibility/loop checks passed. Sources and license statements are in `assets/audio/soundtracks/README.md`.

An independent money review found checkout-correlation races: a recovered transaction could complete a later same-SKU checkout; an old native promise rejection could cancel a new checkout; and an error for another SKU could cancel the active checkout. Each was reproduced before correction and covered by a passing regression. The reviewer accepted the final fixes and found no other must-fix issue in the reviewed scope.

App startup now waits for saved purchase ownership and a successful native entitlement lookup before ad initialization. Remove-ads ownership stops active loaders and subsequent requests; consent completion after disposal cannot start ads. Focused startup/ownership checks passed. Final app suite: 42 tests passed; backend: 21 passed; Pages routing: one passed; lint/typecheck passed. Actual store charges/restores and production ad units remain untested and disabled without configuration.

Live dedicated Pages deployment `3a7d4ee5` returned HTTP200 health with both consumable providers false, and HTTP503 for wallet creation without provider credentials. The official Apple server SDK is loaded inside the request handler because its dependency initialization requires request-time randomness in workerd; the actual local nodejs_compat check passed. No custom cryptographic verifier was added.

## Balance entry for shards (2026-12-04)

The owner requested a currency-balance entry instead of pack buttons in the cosmetic shop. MainMenu and Shop now share the same44px balance button and compact native Modal sheet. It contains the actual store-priced packs and explicit Watch ad +10 choice; the cosmetic grid has its full space back. Disabled/unconfigured states stay visible without fake prices or rewards. iOS waits for Modal.onDismiss before presenting a rewarded ad; ordinary dismissal never starts one. Android uses the completed interaction callback. Two presentation regressions passed; all44 app tests and lint/typecheck passed, plus real-browser360x640 checks for both entrypoints, closing/Escape and control bounds. Billing and ledger logic are unchanged.

## Android 1.1.1 (5), 2026-12-11

The current branch builds signed release AAB and APK files for `com.liorpolak.evade`, with the same version name as iOS and a rising Android versionCode of 5. The existing upload key was reused. Its certificate SHA-256 is `dbae72bf2f3631c81a31239f6ce8323994ac67c67efbb888d2dd9dc0ab9f4c14`. The key and credentials remain in ignored `.local/android-upload.jks` and `.local/android-upload.json`, both mode 600. No key or password was committed.

- AAB: `build/android-1.1.1-build5/evade-release.aab`. SHA-256: `bc0957f881b2e348224813b7c851bc1f3d99ef26c8d2902c5640891a3660d509`.
- APK: `build/android-1.1.1-build5/evade-release.apk`. SHA-256: `4fc96ce0a8b9edb74d75788d8867c7937b24d18cd2525268390d9c0497c0ec44`.
- Gradle release bundle and APK build passed in 6m44s. Strict AAB JAR verification, APK v2 verification against the same upload certificate, ZIP integrity, standalone JavaScript bundle, packaged version/package, Firebase project and 16 KB ZIP alignment passed. AGP emitted nonfatal D8 warnings for existing Google Auth bytecode and JAR manifest-order/POSIX warnings during AAB verification. The strict verifier returned success.
- `npm run check` passed. App tests: 69 passed. Backend tests: 21 passed. Routing tests: 1 passed. No failures.
- Android loads `app-machine/google/evade/google-services.json`, whose parsed configuration matches the repository's Firebase file. The packaged Firebase project is `lior-apps`; automatic screen reporting is false. An optional plugin and runtime guards keep Android functional without Firebase when the shared file is absent.
- Android launch extras now support `--ez uitest true` and `--es rc.paywall_variant b`, including all shared validated flags. No new `ff_` keys were added. Android uses its sample AdMob app ID. Release ads stay disabled until production app and unit IDs are supplied through the documented config keys. Missing, malformed and sample IDs are covered by regressions. See `docs/android-release.md`.

The shared Android lock was acquired before phone access. The Samsung appeared after an initial USB absence. It is SM-A075F, Android 16, native 720x1600. The installed Evade is 1.0.0 (1), signed with AndroidDebug. Its certificate differs from the upload key. The prior APK was saved under the evidence directory. Android denied a local data backup with `run-as: package not debuggable: com.liorpolak.evade`. Replacing the install requires uninstalling and deleting its local game progress. Owner approval was requested before doing that. The shared lock was released while waiting for approval. At this point the new APK has not run on the phone, and no release phone screenshots or crash-log pass is claimed. `store/release-status.json` records that boundary.

No Google Play access, account creation, upload or push occurred. Android account work remaining: create the AdMob app/units and UMP message, and configure Google Play billing products plus provider credentials for live purchasing. Build logs, public signature proof, packaged metadata and source hashes are in `build/android-1.1.1-build5/`.
