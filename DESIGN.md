# Evade design

The hazard field: a dark ground, bone type, one yellow, and the game's own shapes as the only art. Square corners
everywhere; the field never rounds off. This file records the world the shells already ship and the one set of tokens
every screen uses. Code: `ios/App/Model/Theme.swift` and `android/app/src/main/kotlin/com/liorpolak/evade/ui/Theme.kt`.
Machine copy: `.impeccable/design.json` (full) and `design/tokens.json` (faces and palette for shots and site).

## Palette

| Role | Dark | Light | Use |
|---|---|---|---|
| ground | #0A0A0B | #EDEDE6 | screen background |
| surface | #151516 | #E0E0D7 | cards, tiles, chips, rows |
| ink | #EDEDE6 | #0A0A0B | text |
| muted | #A8A8A1 | #494943 | secondary text, group labels |
| accent | #FFD400 | #FFD400 | the one yellow: primary action, scores, diamonds, selection |
| accentText | #FFD400 | #6B5300 | accent as text or selection stroke on ground or surface (4.5:1 on bone); the field and fills keep accent |
| onAccent | #0A0A0B | #0A0A0B | text on accent |
| danger | #FF6B6B | #B3261E | lift ends run, red octagon, errors |
| boost | #64EC7A | #1E6B32 | green octagon text |
| bone | #EDEDE6 | #EDEDE6 | type on the field, which stays dark in both appearances |

## Type

Two faces. Barlow Condensed Bold (display, OFL, `design/fonts`) speaks for the game: titles, numbers and the tracked
uppercase labels. SF Pro / Roboto carry every sentence. Every role scales: iOS `Font.custom(_:size:relativeTo:)` or a
text style, Android `sp` sizes in the Material type scale.

| Token | Face | Size | iOS relative to | Android role | Use |
|---|---|---|---|---|---|
| hero | display | 96 | largeTitle | displayLarge | score hero, game-over score, continue countdown |
| headline | display | 60 | largeTitle | displayMedium | menu wordmark, onboarding step headline and its 100 → 1 art, empty-state headline |
| barTitle | display | 17 iOS / 22 Android | headline | titleLarge size (`BarTitle`) | the screen title in the system bar |
| title | display | 26 | title2 | headlineSmall | sheet and dialog titles, row and pack numbers, balances, HUD score, Best |
| label | display, uppercase, tracking 1.2 | 17 | headline | `Label` (not mapped) | group labels, chips, tile states, controls and hazard labels, button labels |
| body | system | 17 | body | bodyLarge | sentences, tips, onboarding detail |
| detail | system | 15 | subheadline | bodyMedium | dates under the hero, notes, prices |
| caption | system | 13 | footnote | bodySmall | row dates, tile names |
| link | system semibold | 15 | subheadline | `Link` (Roboto semibold) | menu links, Skip |

Material `labelLarge` stays Roboto on purpose: it styles system dialog actions (the reset confirmation), which iOS draws
in SF as a system confirmation dialog. Evade's own buttons and labels apply `Label` or `Title` directly.

Numbers are grouped in the device locale on both platforms ("1,840"): SwiftUI prints an interpolated integer that way;
Android uses `Long.grouped()` in `Theme.kt`.

Evade exception to the portfolio rule "display for titles and hero numbers only": the tracked Barlow label is part of
the world (owner, 2026-12-18: refine, do not redesign), so it is one token, the same everywhere.

## Titles

Every non-game screen (settings, high scores, shop, how to play) puts its title in the system bar in the display
`barTitle` token. iOS: inline navigation title; `Theme.styleNavigationBar` sets a UINavigationBarAppearance once,
after `UIApplication.didFinishLaunchingNotification` (from `App.init` it left the AccentColor at system blue): the
screen ground behind the bar, no hairline, Barlow 17 pt scaled with `.headline`. Android: `EvadeTopBar`, a small
start-aligned M3 `TopAppBar` with `pinnedScrollBehavior`, container the ground, scrolled container `surfaceContainer`
(the surface colour). First content sits `underBar` (8) under the bar. No large titles, no title block under a bar.
Brand moments stay full-bleed without a bar: main menu, onboarding, the run and game over.

## Space and shape

| Token | Value | Use |
|---|---|---|
| margin | 24 | screen side margin, every screen and sheet |
| underBar | 8 | first content under the system bar |
| content | 600 | readable column width plus the margins (648 overall), the same on both platforms; on Android tablets the column centres; on iPad only Settings and small windows keep it (see Wide windows) |
| wide | 40 | iPad: side margin and gap between columns once a screen leaves the column |
| aside | 380 | iPad: the column of text and buttons beside a field |
| section | 28 | between groups |
| item | 16 | card padding, stack gaps |
| small | 10 | label to its content, tips |
| gutter | 6 | between tiles, chips and rows of a grid; a row's number over its bar |
| tight | 4 | text stacked under text inside a tile or row (name over state, diamond to price) |
| radius | 0 | every card, tile, chip, banner and button |

## Wide windows

iPad only. `ScreenLayout` picks by measured window size: under 700 wide, under 560 high or at accessibility type sizes a
screen keeps the phone column. A larger window fills with the field over the content, or beside it from 900 wide in
landscape. `WidePage` scrolls only when the window is too short. A picture has a size of its own and the group is
centred; only the menu's field and a picture beside a full column take all the height.

- Menu: `FieldStage`, the live field at the run's own scale with the equipped player, takes the space between the
  wordmark and the buttons.
- Shop: the loadout (a `FieldStage`, at most twice as high as wide) and the store stay on the left, all six categories on
  the right. A chip jumps to its category.
- High scores: a `Podium` of the top three, then the best score and the list; in landscape they sit beside it. The podium
  is at most 480 high above the list and 620 beside a short one. An empty podium is the no-runs picture, on iPhone too.
- Onboarding: a 16:9 stage over the words and Next, its art up to double size. In landscape they sit beside the stage.
- How to play: two by two, each group under a live piece of the field. The speed meters line up 32 from the longest label.
- Game over and Continue run: a centred sheet as high as its content. iPhone keeps the medium and large detents.

## Art

`FieldBanner` (a still slice of the field, `LoadoutPreview`) is the one banner: content width inside the margin, aspect
5:2, square corners. The phone shop's loadout uses it, and Android's empty high scores. The onboarding stage is the
live field at 4:3 inside the same column. On iOS the player sits in the centre of a preview and moves aside only for an
equipped trail. Shop tiles draw the field at 3:2 in the tile. No art goes full-bleed except the run itself and the
menu's drifting hazards.

## Buttons

| Role | Shape | Use |
|---|---|---|
| primary | accent fill, square, 72 high, `title` | Play, Next, Retry, Watch ad |
| secondary | 2 pt ink outline, square, 52 high, `label` | Game Center leaderboard, Share score, Menu, End run; the main menu's Shop, High scores, How to play, Settings |
| chip | surface fill or accent when selected, square, 44 high, `label` | shop categories; on iPhone in rows of three |
| link | plain text, `link` | Skip |

Main menu: Play and the four secondary buttons stack full width at the bottom of the column, `small` (10) apart. The
secondary buttons there sit on a ground fill so the drifting hazards pass behind their labels; the column scrolls when
landscape or large type would clip it.

## Pickups

The green booster and red debuff octagons (`booster`, `debuff` in `Playfield.properties`) twinkle: radius 28 grows and
shrinks by 14% on a 900 ms sine of play time, with a radial glow of the same colour out to 1.9 × the radius whose
strength breathes 0.25–0.75 with it. One gradient fill and one octagon per pickup, the same numbers on both canvases.
Reduce Motion (iOS) or animations off (Android): the static glow at 0.5, no pulse. This is the field's only glow besides
the player's equipped glow cosmetic.

## Sheets

iOS: continue and game over are one sheet over the run (its content switches; two sheets on one view raced), not
swipe-dismissable, and Menu pops only once the sheet has gone; onboarding stays a full-screen cover (first-run, immersive live
field; Android draws it full screen too). Android: continue and game over stay Material alert dialogs (blocking choice),
styled with the same tokens.
