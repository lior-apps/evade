# Evade

React Native and Expo arcade game for iPhone, iPad, Android phones and tablets.

Run `git submodule update --init -- app-machine`, `npm ci`, `npm start`, `npm run check` and `npm test`. The Apple button SDK imports `prop-types` without declaring it. Keep that runtime dependency and its narrow Knip exception. Native projects are generated with `npx expo prebuild --no-install`; install iOS pods before building. See AGENTS.md for development commands and DELIVERY.md for verified release evidence.

Run `make bundle` to export iOS and Android bundles. CI uses the GitHub App configured with `APP_KIT_APP_ID` and `APP_KIT_APP_KEY` to read the private app-machine submodule. The shared npm package lives in `app-machine/app-kit/js`.

Version 1.2.0 adds optional Apple and Google accounts from Settings. Signed-out play uses the same local stores. Firebase Auth identifies accounts. Firestore documents live under `users/{uid}/evade/state/records/{encoded-record-id}`. No custom backend is deployed.

`syncMerge` from `@lior-apps/app-kit` merges records using `updated_at_ms` in memory. Hermes has no built-in WebAssembly runtime, and this Expo app has no Rust/UniFFI build pipeline. The tests port app-kit's examples and convergence properties, including Unicode ordering. Records have `id`, `updated_at` in milliseconds, `deleted` and an opaque JSON `payload`. Newer wins. At equal times, deletion wins, then the larger UTF-8 payload. Tombstones remain for offline devices.

The commerce snapshot stores immutable shard credits and spends. Purchase credit IDs derive from RevenueCat transaction IDs. Each payment credits once across devices. The displayed balance is the sum of credits minus spends, including concurrent offline spending. An overspent balance remains negative until new credits cover it. Migration resolves historical purchase amounts from RevenueCat and offsets the device opening balance. Missing historical transactions pause cloud sync without discarding device data.

Settings and scores become records in the same durable snapshot. Sync validates remote data, persists the merged result locally and uses Firestore transactions to avoid overwriting a newer remote record. Sign-out and deletion drain pending sync work. Account deletion reauthenticates, deletes Evade records, revokes Apple authorization when applicable and deletes the Firebase user. Local progress stays. The live Apple provider is enabled, but its code-flow team/key configuration is absent; Apple token revocation cannot complete until that external configuration exists. No private key was entered, generated or printed during this run. Apple-linked accounts require iOS to obtain the fresh Apple authorization code needed for revocation.

RevenueCat follows the Firebase UID on sign-in and returns to an anonymous identity on sign-out. Privacy and store copy are prepared locally in `privacy/`, `store/` and `site/`. Nothing is uploaded by build or verification commands.

The play arena measures safe-area layout, caps at 720 by 960 points and preserves its current run when resized. Tablet menus use bounded content and a landscape split layout. Keyboard arrows or WASD move. Space or Enter starts. Escape ends a run. Controllers use the left stick or direction pad, A to start and B to end. Native controls support focus and menu buttons show pointer hover. Test launches with `uitest: true` skip provider sessions, ads, analytics and remote configuration. Only that mode accepts `account_fixture: signed-in` for the delete-confirmation flow.
