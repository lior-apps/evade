# Evade
Read app-machine/AGENTS.md first; it holds every shared rule.
## Core
Rust core: app-machine/app-kit/apps/evade/ (crate evade_core). It owns game rules, the `evade.json` save format, purchases and account sync merge.
## Shells
ios/ (SwiftUI, iPhone and iPad), android/ (Compose, phones and tablets). Generated: ios/Generated, ios/Frameworks, android/app/src/main/{uniffi,jniLibs}. Gameplay tuning shared by both shells: design/gameplay/Playfield.properties. Soundtracks and licences: design/audio/ (copies ship in each shell).
## Commands
make check | make e2e-ios | make e2e-android | make ipa | make apk aab  (from app-machine/app.mk)
App-only: make store-shots-ios, make dev-ios. e2e runs the top-level `.maestro/*.yaml` flows; `.maestro/subflows/` are shared steps and `.maestro/shots/` are screenshot-only passes run by hand. Before upload run make gate-pre APP=evade (scans the IPA for the sample AdMob id).
## App-only switches
Launch with `-uitest` (iOS) or `--ez uitest true` (Android) for the offline mode. `account_fixture=signed-in` restores a test session. Android also takes `--es rc.paywall_variant b`.
## Rules for this app
- This repository is public. Keep signing material, keys and ids that are not already public out of it.
- Keep native `evade.json` saves and store product ids compatible with existing installs.
- Bump `versionCode` in android/app/build.gradle.kts and the build in ios/project.yml for each upload. Release uses the registered ad units in android/ads.properties; debug uses sample units.
- Settings reset keeps diamonds, owned cosmetics and grant history. Product ids removeads, diamonds100, diamonds500, diamonds1500 and entitlement `remove_ads` must stay stable.
- Sign in from Settings: Apple or Google on iOS, Google on Android. Signed-out play stays available.
## Docs
PRODUCT.md (job, pricing, design) · DELIVERY.md (current release + ## Open) · design/tokens.json · store/ (listings, evidence/, inapp/ changelog files)
