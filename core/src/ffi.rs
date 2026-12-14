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
