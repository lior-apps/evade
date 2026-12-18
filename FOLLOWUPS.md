# Follow-ups

## From the consistency pass (2026-12-18, branch style/consistency)

- Store raw screenshots (`store/screenshots/raw/*`) still date from the Expo build (commit 356667a). Not refreshed here:
  simulator Maestro swipes end every run at 0, so 01-play and 04-scores would show an empty board. Needs a
  `scores_fixture` launch argument (seed a few high scores, like `account_fixture`) or an XCUITest
  press-and-drag capture, then a rerun of the six shots in `store/screenshots.json` order on iPhone, iPad 13" and Android.
- app-kit (do not fork here): the shared Settings rows draw rounded cards (`app-machine/app-kit/android/appkit/src/main/kotlin/com/liorpolak/appkit/SettingsRows.kt:87`,
  `RoundedCornerShape(20.dp)`) and iOS `.insetGrouped` rows are rounded too; Evade's world is square. A `ShellTheme` /
  kit shape token (`cardShape`) would let Evade's Settings match the rest of the app.
- app-kit: `ShellTheme.display(_:size:)` takes a free size per call. A small kit type scale (hero/headline/title/label)
  would stop apps from drifting again; Evade now keeps its scale in `ios/App/Model/Theme.swift` and `ui/Theme.kt`.
- Android continue and game over stay Material `AlertDialog`s (now with the square primary/secondary buttons and the
  display tokens); iOS uses sheets. A `ModalBottomSheet` would match iOS more closely; left as is because both are
  blocking choices and the Maestro ids sit on them.
- The ads consent dialog can sit over the Android game-over dialog on a fresh install (seen in the consistency capture
  flow); `human-a11y.yaml` and `core-flow.yaml` handle it, ad hoc flows must too.
- iOS Maestro paywall checks fail on am-evade (iOS 27 sim): the kit paywall opens with "Could not load prices" and
  its Retry has no `paywall.retry` id, so `paywall.buy|...|store.retry` and `paywall.close` within 8 s are never
  visible. Seen in `paywall.yaml` and `human-a11y.yaml` before #45 moved them; the same waits now sit in
  `.maestro/screens.yaml:43` and `.maestro/shots/human-a11y.yaml:53`. The base build cecc804 fails the same
  way on the same sim (rerun 2026-12-18 14:40), so it is not from this pass. Fix in app-kit `AppKitUI/PaywallView.swift`
  (tag the price-error Retry `paywall.retry`) and check the StoreKit configuration on the sim. Evidence:
  `ios/build/maestro/2026-12-18_143029/{paywall,human-a11y}/screenshots/`.
