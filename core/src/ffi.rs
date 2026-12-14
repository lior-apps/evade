//! `UniFFI` exports. Thin wrappers: every rule lives in the module each one calls. The monetization machine,
//! flags, products, analytics and sync merge are exported by `app_kit` itself.

use std::collections::HashMap;

use app_kit::flags::Flags;
use app_kit::products::ProductIds;

use crate::evade::{self, SaleFields, ShardPack};
use crate::migrate::{self, AppData};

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
