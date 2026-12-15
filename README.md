# Evade

Native arcade game for iPhone, iPad, Android phones and tablets. The SwiftUI and Compose apps use the same Rust engine through UniFFI. The engine, purchases, native save formats and sync rules live in `app-machine/app-kit/apps/evade`.

## Build and test

Run `make kit` to initialize the pinned private submodule. See `app-machine/TEMPLATE_CROSS_PLATFORM.md` for the toolchain. CI reads the submodule with the GitHub App configured by `APP_KIT_APP_ID` and `APP_KIT_APP_KEY`.

- `make build-ios` builds the simulator app in `ios-native`. Run `make ios-project` before opening the generated Xcode project.
- `make assemble-android-debug` builds the Compose APK in `android-native`.
- `make check` runs lint, unit tests, iOS UI tests and duplicate detection.
- `make e2e-ios` and `make e2e-android` run the Maestro flows. Android accepts an emulator ID via `ANDROID_SERIAL`.
- `make ipa`, `make apk` and `make aab` produce local release artifacts.

## Accounts

Sign in from Settings using Apple or Google on iOS and Google on Android. Signed-out play uses the same local stores. Firebase Auth identifies accounts. Firestore documents live under `users/{uid}/evade/state/records/{encoded-record-id}`. No custom backend is deployed.

The Rust core captures progress, merges records and restores scores, purchases and cosmetics. Both apps read and write `evade.json` in their private storage. Native persistence tests check scores, settings, cosmetics and duplicate purchase credits after a restart. Signed-out play remains available.

Account deletion requires a fresh sign-in. Apple-linked accounts need iOS to obtain the fresh Apple authorization code for revocation. See `DELIVERY.md` for the history of provider configuration and on-device checks.
