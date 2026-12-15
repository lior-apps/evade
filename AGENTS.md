# Evade

Read `app-machine/AGENTS.md`, the cross-platform contract and `README.md` before changing the app.
The iOS SwiftUI target lives in `ios-native/` and the Kotlin Compose target in `android-native/`.
Change game rules, migration and sync in the factory repo at `app-kit/apps/evade`, then update this app’s submodule pin.
Use `make core-ios core-android` to regenerate the bindings. Never edit generated files.

Keep the AsyncStorage migration, legacy fixtures and store product identifiers compatible with existing installs.
Test account UI using the offline `-uitest` launch mode. The `account_fixture` value `signed-in` restores a test session.
Run `make check` for the native quality gates. This repository is public. Keep signing material outside version control.
