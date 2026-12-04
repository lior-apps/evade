# Evade release verification — 2026-12-04

The redesigned game runs on the connected Samsung SM-A075F (Android 16) and iPhone 17 Pro Max (iOS 27.2.1). Physical evidence is retained locally in `build/evidence/physical/` and excluded from Git.

Evade: standalone Android hold/drag run reached 21 points and Retry; signed iPhone UI test passed menu, instructions, hold/drag, release and Retry (13.693 seconds, zero failures). Lint/typecheck, 16 app tests and 5 purchase-verifier tests passed.

App Store distribution IPA exported and signature verified. Dedicated production upload signing keys were created separately for each Android app, with credentials retained only in ignored local files. Artifact details are in `release-status.json`; signing alone does not prove store ownership.

No App Store/Google Play upload, review submission or release succeeded. App Store Connect rejected upload because the configured bundle has no app record. Store access/product configuration, live purchase/restore and production ads remain unverified. Support email is deliberately unset at the owner's request; public policies/support pages and questionnaires must be completed before submission.

Evade retains 19 dependency audit findings (9 high, 10 moderate); do not treat it as a clean security audit.

Final runtime `50b06e9`: the shared balance sheet opens from MainMenu and Shop on both physical phones. All three soundtrack choices and persisted selection/mute passed; Android system playback confirmed one actual player, zero when muted. Final iPhone UI test20.757s, zero failures. Three shard pack sizes and Watch ad choice are visible and disabled without real provider/store setup. No simulated transaction/ad was credited. Final signed packages and source hashes are under ignored `build/balance-native-2026-12-04/`, with current paths/hashes in the release ledger. App44 tests, backend21 tests, required lint/typecheck and live narrow-screen Pages sheet checks passed. Old packages are superseded by the balance-sheet candidates.
