# Evade delivery design

Reuse the existing Expo game, art, engine and stores across iOS, Android and web. Keep app identity until store ownership and registered products are checked. Local play remains available without an account. Add platform services only when real account configuration is available.

Purchases must come from completed store transactions, use productId rather than transaction id, use RevenueCat package checkout and active entitlements, and reconcile shard transaction IDs into one atomic local balance/grant snapshot. Missing packages or prices hide purchase controls; Restore stays visible. No simulated ad earns a production reward. Missing live ad identifiers disable ads rather than send placeholder requests.

Keep configuration and data isolated to Evade. Never reuse credentials or infrastructure from other projects. Physical tests, authenticated store tests and production releases are separate delivery gates.

## Approved visual direction: Hazard field

Apply the actual Claude critique supplied at `/private/tmp/app-revival-proof/claude-ui-critique.txt`: black #0A0A0B, bone #EDEDE6, signal-yellow primary actions/best scores, danger-red fatal hazard outline. One self-hosted OFL Barlow Condensed Bold font. Existing shared controls become flat, square and accessible; no new UI framework or decorative sun/halos/glow. Main menu uses actual drifting hazard shapes, a 64px upper-left title, compact secondary row and bottom72px Play. Game over preserves the frozen field at40% visibility, shows a120px score/best, isolates the fatal hazard and anchors Retry above safe-area insets. Shop/settings retain every existing operation with the same concise chrome. Owned cosmetic options/colors/IDs, haptics, audio, commerce, tutorials and all engine mechanics stay intact. No new retry delay.
