# Evade

Arcade dodge game for iPhone, iPad, Android phones and tablets. One finger holds and drags to slip through gaps between six shapes at three speeds. Lifting the finger ends the run. Scores, best run, cosmetics and settings stay on the device in `evade.json`. Sign-in (Apple, Google) is optional and syncs through Firebase Auth and Firestore under `users/{uid}/evade/state/records/{id}`; account deletion needs a fresh sign-in. No custom backend.

## Free and Pro

Everything plays free. Remove Ads is a one-time purchase (RevenueCat entitlement `remove_ads`). Diamonds are consumables, one earned per 100 points, with purchasable packs. Both platforms share the product ids. Only public SDK keys are tracked. Restore stays visible; missing packages or prices hide the buy controls and no price is ever invented. Each consumable transaction credits once. Clearing app data loses local progress; Restore does not promise cross-device diamonds. RevenueCat purchase history under its anonymous id is disclosed in `site/privacy-section.html` and `store/privacy-label.md`.

## Omits

No custom purchase verifier or wallet backend. No simulated ad earns a reward, and missing live ad ids disable ads. No retry delay after a run.

## Analytics

Firebase Analytics through the shared app-kit event names, snake_case, flat values. The currency event is `diamonds_changed`.

## Design

Hazard field: a black ground with bone type, signal yellow for primary actions and best scores, and a danger red outline on the fatal hazard. Values live in `design/tokens.json`; the display face is Barlow Condensed Bold and the text face Archivo, both OFL, licences beside the files. Controls are flat, square and accessible. No halos, suns or glow, except on the field's pickups: the green and red octagons pulse, growing and shrinking with a glow of their own colour that breathes with them (owner, 2026-12-18), and hold a static glow under Reduce Motion.

Main menu drifts real hazard shapes behind a large upper-left title and a full-width stack at the bottom: Play, then Shop, High scores, How to play and Settings as full-width secondary buttons (owner, 2026-12-18). Game over keeps the frozen field dimmed, shows a large score and best, isolates the fatal hazard and anchors Retry above the safe area. Settings keeps the same concise chrome.

Settings offers System, Light and Dark; Dark is the default for new installs, existing players and a settings reset. System follows changes while the game is open. Light uses a bone field, a warmer gray panel, ink type and muted graphite, with deep ochre for emphasized text on bone. Primary buttons stay yellow with ink labels in both. Text reaches 4.5:1 on its surface. Equipped cosmetic colours and the fixed exported score card do not change with the theme.

### Screens: the game's art carries them

Owner-approved mock, 2026-12-18. Menus draw the field's own outlines (`Playfield.properties`) in the equipped skin, so every screen looks like the game. No inset-grouped lists outside Settings. Labels and numbers are Barlow Condensed; body text keeps its face and follows Dynamic Type and the font-size setting. Navigation is the platform's own: the screen title sits in the bar in Barlow, an inline title on iOS (system back and edge swipe) and a small start-aligned top app bar on Android (system Back); the menu, onboarding, the run and game over have no bar.

- **Onboarding**: four full-screen steps over the kit's `Tutorial`/`TutorialState`, which keep seen, replay and the `tutorial.*` ids. Steps: hold and drag, dodge (shapes cross from every side), green helps / red hurts, score buys style. Each step is a live mini-field with a two-line Barlow headline and one line under it. Segmented progress, Skip, a 72 pt yellow Next, and Play on the last step, which starts a run. Still frames under Reduce Motion or with animations off.
- **How to play**: a field guide. Hold / drag / lift tiles, a speed ladder with each pair of shapes and a three-bar meter, the two octagons, three short tips.
- **Shop**: the loadout on a strip of field, category chips, then a three-column grid where every tile previews the loadout with that item swapped in. Equipped has a yellow outline. A missing balance is said inline under the grid. Diamond packs and Remove Ads sit below.
- **High scores**: the best run as a 112 pt yellow hero, then rank, score, a bar against the best and a relative date. Empty: a still field, "No runs yet" and Play.
