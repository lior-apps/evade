# Android builds

The application ID is `com.liorpolak.evade`. Increment `versionCode` in `android-native/app/build.gradle.kts` for each new build.

Run `make check` and `make e2e-android` before packaging. Run `make aab` for the bundle or `make apk` for the release APK. Find the artifacts in `android-native/app/build/outputs`. Both commands require the existing upload configuration in the ignored `signing/` directory and the public RevenueCat Android SDK key.

`make android-firebase` copies the Firebase configuration from the pinned submodule. Debug builds use sample ad units. Release builds use the registered units in `android-native/ads.properties`. The build does not upload anything to Google Play.
