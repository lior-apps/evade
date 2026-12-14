//! `UniFFI` exports. Thin wrappers: every rule lives in the module each one calls. The monetization machine,
//! flags, products, analytics and sync merge are exported by `app_kit` itself.

use std::collections::HashMap;

use app_kit::flags::Flags;
use app_kit::products::ProductIds;

use crate::cosmetics::{self, CosmeticCategory, CosmeticItem};
use crate::evade::{self, SaleFields, ShardPack};
use crate::migrate::{self, AppData, LegacyKeys, MigrationResult};
use crate::progress::Settings;

/// Result of applying a purchase grant (credited is 0 when already processed).
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct GrantResult {
    pub data: AppData,
    pub credited: i64,
}

/// Result of buying a cosmetic with diamonds.
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct BuyCosmeticResult {
    pub data: AppData,
    pub bought: bool,
}

#[uniffi::export]
fn evade_product_ids() -> ProductIds {
    evade::product_ids()
}

#[uniffi::export]
fn evade_default_flags() -> Flags {
    evade::default_flags()
}

#[uniffi::export]
fn evade_shard_packs() -> Vec<ShardPack> {
    ShardPack::catalog()
}

#[uniffi::export]
fn evade_cosmetic_catalog() -> Vec<CosmeticItem> {
    cosmetics::catalog()
}

#[uniffi::export]
fn evade_ff_accounts(raw: HashMap<String, String>) -> bool {
    evade::ff_accounts(&raw)
}

#[uniffi::export]
fn evade_sale_fields(raw: HashMap<String, String>) -> SaleFields {
    evade::sale_fields(&raw)
}

#[uniffi::export]
fn evade_sale_badge(sale: SaleFields, product: String, today: String) -> Option<String> {
    evade::sale_badge(&sale, &product, &today)
}

#[uniffi::export]
fn evade_data_from_json(json: String) -> AppData {
    migrate::data_from_json(&json)
}

#[uniffi::export]
fn evade_data_to_json(data: AppData) -> String {
    migrate::data_to_json(&data)
}

#[uniffi::export]
fn evade_should_migrate(native_exists: bool, legacy: LegacyKeys) -> bool {
    migrate::should_migrate(native_exists, &legacy)
}

#[uniffi::export]
fn evade_migrate(legacy: LegacyKeys, native_json: Option<String>, flags: Flags) -> MigrationResult {
    let native = native_json
        .as_deref()
        .filter(|json| !json.is_empty())
        .map(migrate::data_from_json);
    migrate::migrate(&legacy, native.as_ref(), flags)
}

/// Diamonds earned from a finished run: `floor(score / 100)`.
#[uniffi::export]
fn evade_shards_from_score(score: i64) -> i64 {
    if score <= 0 { 0 } else { score / 100 }
}

/// Credit a store purchase once. `credited` is 0 when the grant id was already processed.
#[uniffi::export]
fn evade_apply_purchase_grant(mut data: AppData, grant_id: String, shards: i64) -> GrantResult {
    let credited = data.commerce.apply_purchase_grant(&grant_id, shards).unwrap_or(0);
    GrantResult { data, credited }
}

/// Credit run diamonds once per `tx_id`.
#[uniffi::export]
fn evade_add_shards(mut data: AppData, amount: i64, source: String, tx_id: String) -> AppData {
    let _ = data.commerce.add_shards(amount, &source, &tx_id);
    data
}

/// Spend diamonds to unlock and equip a cosmetic. No-op when already owned or balance is short.
#[uniffi::export]
fn evade_buy_cosmetic(
    mut data: AppData,
    category: CosmeticCategory,
    id: String,
    tx_id: String,
    now_ms: u64,
) -> BuyCosmeticResult {
    let bought = data
        .commerce
        .buy_cosmetic(category, &id, &tx_id, now_ms)
        .unwrap_or(false);
    BuyCosmeticResult { data, bought }
}

/// Equip an owned cosmetic. No-op when not owned.
#[uniffi::export]
fn evade_equip_cosmetic(mut data: AppData, category: CosmeticCategory, id: String, now_ms: u64) -> AppData {
    let _ = data.commerce.equip_item(category, &id, now_ms);
    data
}

/// Reset scores and settings. Diamonds and owned cosmetics stay.
#[uniffi::export]
fn evade_reset_progress(mut data: AppData) -> AppData {
    data.highscores.clear();
    data.settings = Settings::default();
    data
}

/// Ensure settings and high scores exist as sync records before a Firestore pass.
#[uniffi::export]
fn evade_capture_progress(mut data: AppData, now_ms: u64) -> AppData {
    let additions =
        crate::progress::capture_progress(&data.commerce.records, &data.settings, &data.highscores, now_ms);
    if additions.is_empty() {
        return data;
    }
    let _ = data.commerce.merge_records(additions);
    data
}

/// Merge remote sync records (kit `to_apply_locally`), then refresh settings and high scores.
#[uniffi::export]
fn evade_apply_sync_records(mut data: AppData, remote: Vec<app_kit::sync::Record>) -> AppData {
    let _ = data.commerce.merge_records(remote);
    data.settings = crate::progress::apply_settings(&data.commerce.records, &data.settings);
    data.highscores = crate::progress::scores_from_records(&data.commerce.records);
    data
}

/// Write or replace one `setting:*` record from the live settings value.
#[uniffi::export]
fn evade_put_setting(mut data: AppData, key: String, now_ms: u64) -> AppData {
    if !crate::progress::SETTING_KEYS.contains(&key.as_str()) {
        return data;
    }
    let value = match key.as_str() {
        "handedness" => serde_json::Value::String(data.settings.handedness.clone()),
        "soundtrack" => serde_json::Value::String(data.settings.soundtrack.clone()),
        "musicEnabled" => serde_json::Value::Bool(data.settings.music_enabled),
        "sfxEnabled" => serde_json::Value::Bool(data.settings.sfx_enabled),
        "hapticsEnabled" => serde_json::Value::Bool(data.settings.haptics_enabled),
        "hasSeenTutorial" => serde_json::Value::Bool(data.settings.has_seen_tutorial),
        _ => return data,
    };
    let stamp = next_stamp(&data.commerce.records, now_ms);
    let _ = data
        .commerce
        .merge_records(vec![crate::progress::setting_record(&key, &value, stamp)]);
    data
}

/// Append a `score:*` record for a finished run.
#[uniffi::export]
fn evade_put_score(mut data: AppData, score: i64, date_iso: String, now_ms: u64) -> AppData {
    let entry = crate::progress::HighscoreEntry {
        score,
        date: date_iso,
    };
    data.highscores = crate::progress::add_score(&data.highscores, entry.score, &entry.date);
    let stamp = next_stamp(&data.commerce.records, now_ms);
    let _ = data
        .commerce
        .merge_records(vec![crate::progress::score_record(&entry, stamp)]);
    data
}

fn next_stamp(records: &[app_kit::sync::Record], now_ms: u64) -> u64 {
    records
        .iter()
        .map(|r| r.updated_at_ms.saturating_add(1))
        .max()
        .unwrap_or(0)
        .max(now_ms)
}
