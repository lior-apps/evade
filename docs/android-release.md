# Android releases

Package: `com.liorpolak.evade`. Expo's `version` is the version name. Increment `android.versionCode` for each new Android build. The current candidate is 1.1.1 (6).

## Build and sign

```sh
npm run check
npm test
npx expo prebuild --platform android --no-install
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ANDROID_HOME="$HOME/Library/Android/sdk" python3 scripts/build-android-upload.py
```

The script builds release AAB and APK files, verifies both signatures against the persistent upload certificate, and copies the artifacts into `build/android-<version>-build<versionCode>/`. The APK includes all configured ABIs and its JavaScript bundle. It runs without Metro.

The existing key is `.local/android-upload.jks`. Passwords and alias are in `.local/android-upload.json`. Both files have mode 600. `.local/` and `build/` are ignored by Git. The script handles the checkout move without replacing the upload key. Back up both signing files securely. The public certificate SHA-256 is `dbae72bf2f3631c81a31239f6ce8323994ac67c67efbb888d2dd9dc0ab9f4c14`.

## Google configuration

The build reads `~/Web/app-machine/google/evade/google-services.json` when present. The optional Firebase plugin leaves Android Google Services integration out when the file is absent. Analytics and Remote Config then remain idle, and local flag defaults apply. The iOS Firebase plugin remains configured independently. `firebase.json` disables automatic screen reporting because navigation sends explicit screen events.

Android uses Google's sample AdMob app ID until the Android account configuration exists. Debug builds use Google's sample interstitial and rewarded units. Release code rejects missing, malformed and sample app/unit IDs before consent or ad initialization. Configure these build keys together when Android production IDs are available:

- `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID`
- `EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID`
- `EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID`

Source for the sample IDs: [Google Android test ads](https://developers.google.com/admob/android/test-ads).

## Phone testing

Acquire the shared phone lock before installation or launch:

```sh
mkdir ~/Web/app-machine/.android.lock
```

If acquisition fails, wait 20 seconds, then run the same command again. Do not use a shell loop. Release the lock after testing:

```sh
rmdir ~/Web/app-machine/.android.lock
```

Every ADB command must select `-s R9ZL50GXW9W`. Other devices belong to other projects. Install with `adb -s R9ZL50GXW9W install -r build/android-1.1.1-build6/device/evade-device.apk`. The Samsung retains the project debug certificate. Re-sign a separate release APK copy with android/app/debug.keystore, verify its certificate against a fresh pull of the installed APK, and install that matching device copy. Keep the upload-signed AAB/APK unchanged. Do not remove an existing install to resolve a signature mismatch because that deletes its local game data.

Android launch extras provide the same flags as iOS launch arguments. Force-stop Evade before launching with extras so a new process reads the values:

```sh
adb -s R9ZL50GXW9W shell am force-stop com.liorpolak.evade
adb -s R9ZL50GXW9W shell am start -n com.liorpolak.evade/.MainActivity --ez uitest true --es rc.paywall_variant b
```

`uitest` skips custom analytics, Remote Config networking, consent and ads. Other shared keys accept `--es rc.<key> <value>`. Values pass through the shared validation and clamps. Omit the extras on the next cold launch to return to normal behavior. These overrides do not create store products, prices, purchases or rewards.

Capture four screenshots from the release APK in `store/screenshots/android/`. Keep the device's native dimensions. Inspect the captures and the app's logcat output before recording a successful physical run in `store/release-status.json`.

Purchases now use RevenueCat with the same product IDs as iOS; see [the purchase design](revenuecat.md). Until Play products exist and packages have prices, purchase buttons are hidden. Restore stays available and reports its result. No verifier URL or server credentials are needed.
