# Evade

Arcade dodge game for iPhone, iPad, Android phones and tablets. One finger holds and drags to slip through gaps between six shapes at three speeds. Lifting the finger ends the run. Scores, best run, cosmetics and settings stay on the device in `evade.json`. Sign-in (Apple, Google) is optional and syncs through Firebase Auth and Firestore under `users/{uid}/evade/state/records/{id}`; account deletion needs a fresh sign-in. No custom backend.

## Free and Pro

Everything plays free. Remove Ads is a one-time purchase (RevenueCat entitlement `remove_ads`). Diamonds are consumables, one earned per 100 points, with purchasable packs. Both platforms share the product ids. Only public SDK keys are tracked. Restore stays visible; missing packages or prices hide the buy controls and no price is ever invented. Each consumable transaction credits once. Clearing app data loses local progress; Restore does not promise cross-device diamonds. RevenueCat purchase history under its anonymous id is disclosed in `site/privacy-section.html` and `store/privacy-label.md`.

## Omits

No custom purchase verifier or wallet backend. No simulated ad earns a reward, and missing live ad ids disable ads. No retry delay after a run.

## Analytics

Firebase Analytics through the shared app-kit event names, snake_case, flat values. The currency event is `diamonds_changed`.

## Design

Hazard field: a black ground with bone type, signal yellow for primary actions and best scores, and a danger red outline on the fatal hazard. Values live in `design/tokens.json`; the display face is Barlow Condensed Bold and the text face Archivo, both OFL, licences beside the files. Controls are flat, square and accessible. No halos, suns or glow.

Main menu drifts real hazard shapes behind a large upper-left title, a compact secondary row and a Play button at the bottom. Game over keeps the frozen field dimmed, shows a large score and best, isolates the fatal hazard and anchors Retry above the safe area. Shop and Settings keep the same concise chrome.

Settings offers System, Light and Dark; Dark is the default for new installs, existing players and a settings reset. System follows changes while the game is open. Light uses a bone field, a warmer gray panel, ink type and muted graphite, with deep ochre for emphasized text on bone. Primary buttons stay yellow with ink labels in both. Text reaches 4.5:1 on its surface. Equipped cosmetic colours and the fixed exported score card do not change with the theme.
