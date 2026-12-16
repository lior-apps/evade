# Evade delivery design

Use the shared Rust game engine with SwiftUI and Compose. Preserve existing artwork and player progress. Keep app identity until store ownership and registered products are checked. Local play remains available without an account. Add platform services only when real account configuration is available.

Purchases must come from completed store transactions, use productId rather than transaction id, use RevenueCat package checkout and active entitlements, and reconcile shard transaction IDs into one atomic local balance/grant snapshot. Missing packages or prices hide purchase controls; Restore stays visible. No simulated ad earns a production reward. Missing live ad identifiers disable ads rather than send placeholder requests.

Keep configuration and data isolated to Evade. Never reuse credentials or infrastructure from other projects. Physical tests, authenticated store tests and production releases are separate delivery gates.

## Approved visual direction: Hazard field

`design/tokens.json` is the source of the palette and faces; the display face is Barlow Condensed.

Apply the actual Claude critique supplied at `/private/tmp/app-revival-proof/claude-ui-critique.txt`: black #0A0A0B, bone #EDEDE6, signal-yellow primary actions/best scores, danger-red fatal hazard outline. One self-hosted OFL Barlow Condensed Bold font. Existing shared controls become flat, square and accessible; no new UI framework or decorative sun/halos/glow. Main menu uses actual drifting hazard shapes, a 64px upper-left title, compact secondary row and bottom72px Play. Game over preserves the frozen field at40% visibility, shows a120px score/best, isolates the fatal hazard and anchors Retry above safe-area insets. Shop/settings retain every existing operation with the same concise chrome. Owned cosmetic options/colors/IDs, haptics, audio, commerce, tutorials and all engine mechanics stay intact. No new retry delay.

## Appearance

Settings offers System, Light and Dark. Dark is the default for new installs, existing players and a settings reset. The choice stays on this device. System follows changes while the game is open. The OS chooses the launch artwork before JavaScript runs. Keep it visible until settings and the display font are ready.

Dark uses the black field and bone type. Light uses a bone field (#EDEDE6), a warmer gray panel (#E0E0D7), ink (#0A0A0B) and muted graphite (#494943). Keep yellow (#FFD400) with ink labels for primary buttons in both. Use deep ochre (#3D3300) for emphasized text on bone. Text must reach 4.5:1 on its surface. Keep equipped cosmetic colors and the fixed exported score card.
