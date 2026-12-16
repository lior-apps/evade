# Human test: Evade a11y

Release simulator build with embedded JS (`ENTRY_FILE=src/index.ts`, scheme Evade, Release-iphonesimulator). Devices: `a11y-evade-se` (iPhone SE class) and `a11y-evade-promax`. Largest Dynamic Type: `accessibility-extra-extra-extra-large`. No physical phones.

## Job 1: Play a round (fresh install)

Steps: clear install → Skip/tracking if shown → Play → tap to die → Results → Menu.

Felt fine. Play and Results stay usable at XXXL. Menu labels are sentence case (High scores, How to play).

Fixed earlier in this branch: decorative backgrounds/explosions hidden from VoiceOver; reduce-motion honored.

Screenshots: `store/screenshots/a11y/after-se/menu-xxxl.png`, `results.png`; Maestro `build/maestro-after-light/`.

## Job 2: Shop and shards

Steps: Menu → Shop → browse categories → Back. Shard row `0 +` reads as a control (accessibility label from shared strings).

No duplicate buy paths. Back always returns to Menu.

Screenshot: `store/screenshots/a11y/after-se/shop.png`.

## Job 3: Settings and paywall (with “lived-in” prefs)

Steps from fresh, then again after playing: open Settings; switch Appearance System / Light / Dark; leave music/SFX/vibration on; open Remove ads paywall; close; scroll Privacy / Support / Purchases / About; open Replay tutorial and Skip; Rate/Help rows show external-link icon.

### Confusing or broken (fixed)

1. **Remove ads clipped at XXXL** (“Remo / ve ads”) on the Plan row.
   - Before: `store/screenshots/a11y/before-se/settings-top-light-clip.png`, `store/evidence/human-test-shots/fixes/before-remove-ads-clip.png`
   - After: Plan stacks the CTA under Free when `fontScale >= 1.3`; button uses a lower max font multiplier.
   - After shots: `store/screenshots/a11y/after-se/settings-top-light.png`, `store/evidence/human-test-shots/fixes/after-remove-ads.png`

2. **Appearance label broke mid-word** (“Appearanc / e”).
   - Fix: `flex: 1` + `maxFontSizeMultiplier={2}` on the Appearance title.

3. **Handedness labeled “Hand”** (too vague next to the help topic “Handedness”).
   - Before mid scroll: `store/evidence/human-test-shots/fixes/before-hand-label.png`
   - Fix in `src/i18n/locales/en.ts`: `handedness: 'Handedness'`.

### Settings layout check (rule 9)

Order verified: Plan → Preferences (Appearance, audio, handedness, tutorial, reset) → Privacy → Support → Purchases → About. External rows use accent + `arrow-up-right`; internal use chevron. Destructive reset is last in Preferences and red. Light and dark tops/bottoms inspected on SE and Pro Max under `store/screenshots/a11y/after-se/` and `after/`.

## Not applicable for Evade

No forms, currency/units/week-start, widgets, or watch targets. Android shell not prebuilt in this worktree; RN `accessibilityLabel` / `importantForAccessibility` / 48 dp min heights cover TalkBack when Android is built.
