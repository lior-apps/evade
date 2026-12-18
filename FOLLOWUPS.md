# Follow-ups

## From the consistency pass (2026-12-18, branch style/consistency)

- Store screenshots still show the 1.0.0 screens. Reshoot `store/screenshots/raw/{en-US,ipad-13,android-phone,android-tablet7}`
  in `store/screenshots.json` order with the `scores_fixture=seeded` launch switch so High scores shows data.
  `scripts/store-shots-ios.sh` still writes to `store/screenshots/en-US` rather than `raw/`.
- app-kit (do not fork here): the shared Settings rows draw rounded cards (`app-machine/app-kit/android/appkit/src/main/kotlin/com/liorpolak/appkit/SettingsRows.kt:87`,
  `RoundedCornerShape(20.dp)`) and iOS `.insetGrouped` rows are rounded too; Evade's world is square. A `ShellTheme` /
  kit shape token (`cardShape`) would let Evade's Settings match the rest of the app.
- app-kit: Android `AppScaffold` (`app-machine/app-kit/android/appkit/src/main/kotlin/com/liorpolak/appkit/AppScaffold.kt:120`)
  always draws `NavigationSuiteScaffold`, so Evade (one tab, `RootScreen.kt:50`) shows a bottom bar with a single
  "Menu" item on every screen, under the run field too. iOS has no tab bar. Fix in the kit: pass
  `layoutType = NavigationSuiteType.None` to `NavigationSuiteScaffold` when `navigator.tabs.size < 2`.
- app-kit: button and dialog shape. The kit's Plan row draws "Remove ads" as a yellow capsule
  (`app-machine/app-kit/swift/Sources/AppKitUI/SettingsRows.swift:112-113`) with "Free" in the display face, and the
  Android consent and kit dialogs use M3's 28 dp rounded shape, while every Evade button and dialog is square. A
  `ShellTheme.buttonShape` / `dialogShape` (next to the `cardShape` item above) would let Evade keep one shape per role.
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
  `ios/build/maestro/2026-12-18_143029/{paywall,human-a11y}/screenshots/`. Round 2 (2026-12-18 15:47, tree 1b8e8a4) failed the same wait in `.maestro/screens.yaml`, after the
  new Handedness help step passed: `ios/build/maestro/2026-12-18_154702/screens/`.
