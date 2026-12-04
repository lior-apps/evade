# Evade delivery evidence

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
- Purchases now use typed SDK APIs, platform request nesting, store event listeners, verified product/transaction matching and nonconsumable completion. iOS checks StoreKit verification and revocation. Android requires a trusted HTTPS verification endpoint (see `.env.example`). Pending, failed, mismatched or unverifiable transactions never grant. Restore matches `productId` and verifies the entitlement. App billing lifetime no longer reconnects on every entitlement change. Existing player balances and saved entitlements preserved.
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

Applied the approved direction from the actual Claude critique at `/private/tmp/app-revival-proof/claude-ui-critique.txt`. Shared controls now use flat black/bone/yellow, square edges, one OFL Barlow Condensed Bold font, stable touch targets and no decorative glow/sun/halos. Main menu uses the actual three hazard shapes, a64px title, compact action row and bottom72px Play. Ambient drift respects reduced-motion settings. Game over dims the frozen field to40%, removes the duplicate HUD/panel and shows a120px score/best plus anchored Retry and accessible Menu control. Red outlines the actual killing hazard. Medium-shape rotation is now in its shared animated transform, so the live hazard and fatal outline both show the intended45-degree diamond. Collision math, retry delay, engine pacing, haptics, commerce, audio and owned cosmetic IDs/options/colors are preserved. Instructions reuse the actual enemy lifetime-color calculation.

Replaced all four Expo template assets using `assets/hazard-mark.svg` and `scripts/render-assets.sh` (existing ImageMagick). Store icon1024x1024 is RGB/opaque; splash is opaque; favicon64x64. Android foreground1024x1024 is transparent and a pixel mask assertion confirms every visible pixel lies within the central312px-radius safe circle. Black adaptive/splash backgrounds configured. Renderer assertions passed; icon visually inspected. No AI-generated art or new packages used.

Validation: required check passed; existing16 app tests and5 backend tests passed. Real browser at360x640,390x844 and1280x900 verified44px secondary controls,72px Play/Retry safe bounds, menu/shop/settings/scores navigation, first-play tutorial, hold/drag gameplay, death and retry with no uncaught errors. A separate actual-collision run reached79 points, froze the field and verified/rendered the red fatal outline. Screenshots inspected: `evade-hazard-menu-360.png`, `evade-hazard-menu-390.png`, `evade-hazard-gameover.png`, `evade-hazard-fatal-outline.png`, `evade-hazard-shop.png`, `evade-hazard-settings.png`, `evade-hazard-instructions.png` under `/private/tmp/app-revival-proof/`.

Native regeneration passed after new assets. iPhone development-signed Release build **BUILD SUCCEEDED** at `/private/tmp/evade-ios-build/Build/Products/Release-iphoneos/evade.app`; Android standalone arm64 Release **BUILD SUCCESSFUL in27s** at `android/app/build/outputs/apk/release/app-release.apk`. Updated distribution archive **ARCHIVE SUCCEEDED** at `/private/tmp/evade-hazard-store-2026-12-04/Evade.xcarchive`. Release agent owns final IPA export/proof and publishing this frozen tested `dist/`. Parent owns physical-device testing; no devices operated here. Existing backend/store credential gates remain unchanged. No store upload performed here.

## Separate Google Play upload signer and AAB (2026-12-04)

Created a separate permanent Evade upload key at `/Users/liorpollak/Web/evade/.local/android-upload.jks`, alias `evade-upload`, RSA2048, self-signed certificate validity10000days. Random passwords live only in mode600 `.local/android-upload.json`; the keystore is also mode600 inside mode700 `.local/`. No credentials or key material were printed or committed. Shared Git excludes guard `.local/` and `/build/` in main/all worktrees; tracked branch `.gitignore` includes both. Main checkout remains clean.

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
