> Historical Expo release notes. See [the native build guide](../README.md) for the current app.

# Analytics

Use the typed `track*` helpers exported from `src/analytics`. Payloads are flat
primitive values; event and parameter names use snake_case, at most 40 characters,
and events have at most 25 parameters. Internal shard identifiers remain unchanged;
the currency event is now `diamonds_changed`.

## Providers

`AnalyticsProvider` in `src/analytics/provider.ts` has `name`, `init()`,
`track(event, props)`, `screen(name, props)`, `identify(userId, traits)`,
`setUserProperties(props)`, and `reset()`. Methods may be synchronous or asynchronous.
Each provider initializes once and receives ordered calls in its own queue. An init
failure disables only that provider; an individual call failure is caught and later
calls still run. UI callers never wait for delivery.

Implement the interface, import the implementation, and add or replace one entry
in the single `providers` list in `src/analytics/analytics.ts`. Call sites stay unchanged.
`identify`, `setUserProperties`, `trackScreen`, and `resetAnalytics` fan out too.
Identity uses the existing persisted, app-generated anonymous ID.

- Firebase uses native Google Analytics on iOS/Android and the existing Firebase
  web fallback. Its existing release-only collection setting is retained.
- PostHog requires `EXPO_PUBLIC_POSTHOG_KEY`; `EXPO_PUBLIC_POSTHOG_HOST` defaults to
  `https://us.i.posthog.com`. The SDK is lazy-required only in native builds, avoiding
  native module loading on web and Expo Go. Missing SDK/module errors are isolated.
  Automatic lifecycle capture is disabled because the app emits those events.
- Debug always retains the last 50 tracked events/screen views in memory.
  `getDebugEventLog()` returns a snapshot, with timestamps in milliseconds.
  `getFlags().analyticsConsole` controls console output; reset clears the log.
- App Store Connect App Analytics is automatic. There is no separate Apple SDK;
  Firebase supplies native iOS event collection.

App startup and store updates sync `build_variant` (`dev` | `release`, from `__DEV__`
before the first event), `app_version`, `platform`, `handedness`, `soundtrack`,
`has_removed_ads`, and `high_score_bucket` (`0`, `1_99`, `100_999`, `1000_plus`).
Hydration updates properties without reporting user setting changes.
Firebase stores user property values as strings.

## Event catalogue

| Event | Params | Where fired |
| --- | --- | --- |
| screen_view | screen_name; Firebase also screen_class | App NavigationContainer onReady/onStateChange; only when active route changes |
| app_opened | source, app_version | App analytics startup, cold open |
| app_backgrounded | — | AppState entering background |
| app_foregrounded | — | AppState returning to active |
| session_ended | duration_seconds | Legacy exported helper; no current caller |
| tutorial_started | — | Exported helper for parallel tutorial UI |
| tutorial_step_viewed | step, step_name | Exported helper for parallel tutorial UI |
| tutorial_completed | — | Exported helper for parallel tutorial UI |
| tutorial_skipped | step | Exported helper for parallel tutorial UI |
| game_started | cosmetics (JSON string) | Play, first touch of a run |
| game_ended | score, duration_ms, enemies_dodged, close_dodges, boosters_collected, debuffs_collected, death_cause, death_shape, death_tier, continues_used, high_score | Play, final game over after continue decision |
| close_dodge | enemy_tier | Engine near miss → Play callback |
| booster_collected | booster_type | Engine collection → Play callback |
| debuff_collected | debuff_type | Engine collection → Play callback |
| continue_offered | score_at_continue | Play, displaying continue modal |
| continue_used | method, score_at_continue | Play, successful rewarded continue |
| continue_declined | score_at_continue | Play, declining continue |
| shop_viewed | — | Shop mount (`trackShopOpened` retained) |
| shop_category_viewed | category | Shop initial category and category taps |
| item_previewed | item_id, category, price | Shop purchase preview/confirmation |
| item_purchased | item_id, category, price | Shop after durable cosmetic purchase |
| item_equipped | item_id, category | Shop equip action or automatic equip after purchase |
| diamond_sheet_opened | — | Diamond balance button tap |
| diamonds_changed | previous, new, reason | Commerce earned/spent/purchased balance changes (`trackShardsChanged` retained) |
| iap_initiated | product_id, price | IAP native checkout request |
| iap_completed | product_id, price, shards_granted (optional) | IAP verified successful checkout |
| iap_failed | product_id, error | IAP native error, verification failure, request rejection, timeout or interrupted checkout |
| ad_requested | ad_type, placement | AdManager preload and presentation requests |
| ad_shown | ad_type, placement | AdManager presentation attempt with a ready ad |
| ad_completed | ad_type, placement, reward_granted | AdManager rewarded close; interstitial show promise resolves |
| ad_failed | ad_type, placement, error | AdManager load/show error or unavailable presentation |
| setting_changed | setting, old_value, new_value | App settings subscription, includes toggles, handedness, soundtrack, tutorial preference and reset |
| soundtrack_changed | old_value, new_value | App settings subscription when soundtrack changes |
| leaderboard_opened | success | Native leaderboard service open result, including unavailable/error |
| game_center_sign_in | success | Game service sign-in result (also used for Android Play Games) |
| feature_flag_changed | flag, old_value, new_value | App shared feature-flag subscription, includes resets |

`duration_ms` is active engine play time, excluding pauses and continue/ad dialogs.
Run counters survive continues and reset on retry. `enemies_dodged` counts enemies
that despawn/expire while alive, excluding shield/continue removals. A close dodge
is counted once per enemy when it enters the 20px band outside the collision radius
and then exits that band alive. Death tiers map to circle/diamond/triangle;
finger lifts report `none`. `high_score` compares against the best score before
saving this run. Ad preload placement is `preload`; diamond ads retain the internal
placement value `shards`.

Local verification: `npm run check` and `npm test`. RevenueCat delivery requires platform public SDK keys, configured store products and native builds. Unit tests prove local transaction reconciliation; native StoreKit evidence is recorded separately.
