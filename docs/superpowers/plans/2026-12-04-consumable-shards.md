# Verified consumable shards implementation plan

> Execute inline using superpowers:executing-plans. Parent approved the scope; no App.tsx or hosting-wrapper edits.

**Goal:** Sell existing100/500/1500 shard packs through real native stores without duplicate/lost grants.
**Architecture:** Existing expo-iap and Zustand; one durable commerce snapshot and serialized AsyncStorage writes. Existing Pages verifier gains a D1 wallet capability/grant ledger and Apple’s official server verification library. No account UI or cloud cosmetic sync.

- [x] Test then implement one commerce snapshot, legacy migration, durable grant dedupe, atomic cosmetic spend/unlock and reset preservation.
- [x] Test then implement D1 wallet/grant/ack operations and provider verification. Parent applies `backend/schema.sql` using `PURCHASES_DB`.
- [x] Extend existing native purchase manager: actual product metadata, exact transaction match, durable grant then ack then finish, interrupted recovery and unavailable states.
- [x] Add only three shard pack actions to Shop. Keep Settings reset limited to scores/settings. Coordinate shared Settings with audio owner.
- [x] Run focused tests plus required lint/typecheck; give parent exact files for coordinated commit/review. No phones, cloud changes, pushes or fake purchase proof.

Limits: device-scoped currency/cosmetics. Clearing app data loses access; finished consumables are not restored as permanent entitlements. Missing real credentials/products disable checkout. Runtime reset preserves all commerce data.
