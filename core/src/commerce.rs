//! Commerce state: ledger records, cosmetic ownership/equipment, rewarded-ad day counters, purchase grants.

use std::collections::BTreeSet;

use app_kit::sync::{self, Record};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::cosmetics::{self, CosmeticCategory};
use crate::ledger::{self, earn_tx, purchase_tx, spend_tx};
use crate::records::{live, value_record};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, uniffi::Record)]
#[serde(rename_all = "camelCase", default)]
pub struct EquippedCosmetics {
    pub player_color: String,
    pub player_shape: String,
    pub player_trail: String,
    pub player_glow: String,
    pub enemy_theme: String,
    pub background_theme: String,
}

impl Default for EquippedCosmetics {
    fn default() -> Self {
        Self {
            player_color: cosmetics::default_owned(CosmeticCategory::PlayerColor).to_owned(),
            player_shape: cosmetics::default_owned(CosmeticCategory::PlayerShape).to_owned(),
            player_trail: cosmetics::default_owned(CosmeticCategory::PlayerTrail).to_owned(),
            player_glow: cosmetics::default_owned(CosmeticCategory::PlayerGlow).to_owned(),
            enemy_theme: cosmetics::default_owned(CosmeticCategory::EnemyTheme).to_owned(),
            background_theme: cosmetics::default_owned(CosmeticCategory::BackgroundTheme).to_owned(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, uniffi::Record)]
#[serde(rename_all = "camelCase", default)]
pub struct OwnedCosmetics {
    pub player_color: Vec<String>,
    pub player_shape: Vec<String>,
    pub player_trail: Vec<String>,
    pub player_glow: Vec<String>,
    pub enemy_theme: Vec<String>,
    pub background_theme: Vec<String>,
}

impl Default for OwnedCosmetics {
    fn default() -> Self {
        Self {
            player_color: vec![cosmetics::default_owned(CosmeticCategory::PlayerColor).into()],
            player_shape: vec![cosmetics::default_owned(CosmeticCategory::PlayerShape).into()],
            player_trail: vec![cosmetics::default_owned(CosmeticCategory::PlayerTrail).into()],
            player_glow: vec![cosmetics::default_owned(CosmeticCategory::PlayerGlow).into()],
            enemy_theme: vec![cosmetics::default_owned(CosmeticCategory::EnemyTheme).into()],
            background_theme: vec![cosmetics::default_owned(CosmeticCategory::BackgroundTheme).into()],
        }
    }
}

impl OwnedCosmetics {
    fn list(&self, category: CosmeticCategory) -> &[String] {
        match category {
            CosmeticCategory::PlayerColor => &self.player_color,
            CosmeticCategory::PlayerShape => &self.player_shape,
            CosmeticCategory::PlayerTrail => &self.player_trail,
            CosmeticCategory::PlayerGlow => &self.player_glow,
            CosmeticCategory::EnemyTheme => &self.enemy_theme,
            CosmeticCategory::BackgroundTheme => &self.background_theme,
        }
    }

    fn list_mut(&mut self, category: CosmeticCategory) -> &mut Vec<String> {
        match category {
            CosmeticCategory::PlayerColor => &mut self.player_color,
            CosmeticCategory::PlayerShape => &mut self.player_shape,
            CosmeticCategory::PlayerTrail => &mut self.player_trail,
            CosmeticCategory::PlayerGlow => &mut self.player_glow,
            CosmeticCategory::EnemyTheme => &mut self.enemy_theme,
            CosmeticCategory::BackgroundTheme => &mut self.background_theme,
        }
    }

    fn to_persist_map(&self) -> Value {
        json!({
            "playerColor": self.player_color,
            "playerShape": self.player_shape,
            "playerTrail": self.player_trail,
            "playerGlow": self.player_glow,
            "enemyTheme": self.enemy_theme,
            "backgroundTheme": self.background_theme,
        })
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default, uniffi::Record)]
#[serde(rename_all = "camelCase", default)]
pub struct CommerceState {
    pub records: Vec<Record>,
    pub balance: i64,
    pub total_earned: i64,
    pub total_spent: i64,
    pub last_rewarded_ad_date: Option<String>,
    pub rewarded_ads_today: u32,
    pub owned: OwnedCosmetics,
    pub equipped: EquippedCosmetics,
    pub processed_grants: Vec<String>,
}

impl CommerceState {
    /// Recompute ledger totals and cosmetics from `records`.
    ///
    /// # Errors
    /// When a `tx:*` payload is not a valid integer ledger entry.
    pub fn refresh_from_records(&mut self) -> Result<(), String> {
        let totals = ledger::totals(&self.records)?;
        let cosmetics = restore_cosmetics(&self.records);
        self.balance = totals.balance;
        self.total_earned = totals.total_earned;
        self.total_spent = totals.total_spent;
        self.processed_grants = totals.processed_grants;
        self.owned = cosmetics.owned;
        self.equipped = cosmetics.equipped;
        Ok(())
    }

    /// Merge remote sync records, then refresh derived fields.
    ///
    /// # Errors
    /// When refreshed ledger totals are invalid.
    pub fn merge_records(&mut self, remote: Vec<Record>) -> Result<(), String> {
        self.records = sync::merge(self.records.clone(), remote).merged;
        self.refresh_from_records()
    }

    /// Append an earn transaction when `amount` is a positive safe integer.
    ///
    /// # Errors
    /// When refreshed ledger totals are invalid.
    pub fn add_shards(&mut self, amount: i64, source: &str, tx_id: &str) -> Result<(), String> {
        if !valid_amount(amount) {
            return Ok(());
        }
        self.records.push(earn_tx(tx_id, amount, source));
        self.refresh_from_records()
    }

    /// Credit a store purchase once. Returns credited shards (0 when already processed).
    ///
    /// # Errors
    /// When the grant is invalid or ledger refresh fails.
    pub fn apply_purchase_grant(&mut self, grant_id: &str, shards: i64) -> Result<i64, String> {
        if grant_id.is_empty() || grant_id.len() > 256 || !valid_amount(shards) {
            return Err("Invalid purchase grant".into());
        }
        if self.processed_grants.iter().any(|id| id == grant_id) {
            return Ok(0);
        }
        self.records = sync::merge(self.records.clone(), vec![purchase_tx(grant_id, shards)]).merged;
        self.refresh_from_records()?;
        Ok(shards)
    }

    #[must_use]
    pub fn is_owned(&self, category: CosmeticCategory, id: &str) -> bool {
        self.owned.list(category).iter().any(|owned| owned == id)
    }

    /// Debit shards and unlock+equip a catalog cosmetic in one snapshot.
    ///
    /// # Errors
    /// When ledger refresh fails after the purchase records are appended.
    pub fn buy_cosmetic(
        &mut self,
        category: CosmeticCategory,
        id: &str,
        tx_id: &str,
        now_ms: u64,
    ) -> Result<bool, String> {
        let Some(item) = cosmetics::find(category, id) else {
            return Ok(false);
        };
        if item.price == 0 || self.is_owned(category, id) || self.balance < i64::from(item.price) {
            return Ok(false);
        }
        let price = i64::from(item.price);
        let stamp = next_timestamp(&self.records, now_ms);
        self.records.push(spend_tx(tx_id, price));
        self.records.push(live(
            format!("owned:{}:{id}", category.wire_name()),
            stamp,
            "true",
        ));
        self.records.push(value_record(
            format!("equipped:{}", category.wire_name()),
            &Value::String(id.to_owned()),
            stamp,
        ));
        self.refresh_from_records()?;
        Ok(true)
    }

    /// Equip an owned cosmetic. Returns `Ok(false)` when the item is not owned.
    ///
    /// # Errors
    /// When ledger refresh fails after the equip record is merged.
    pub fn equip_item(&mut self, category: CosmeticCategory, id: &str, now_ms: u64) -> Result<bool, String> {
        if !self.is_owned(category, id) {
            return Ok(false);
        }
        let stamp = next_timestamp(&self.records, now_ms);
        let additions = vec![value_record(
            format!("equipped:{}", category.wire_name()),
            &Value::String(id.to_owned()),
            stamp,
        )];
        self.records = sync::merge(self.records.clone(), additions).merged;
        self.refresh_from_records()?;
        Ok(true)
    }

    #[must_use]
    pub fn can_watch_rewarded_ad(&self, today: &str) -> bool {
        match &self.last_rewarded_ad_date {
            Some(day) if day == today => self.rewarded_ads_today < 3,
            _ => true,
        }
    }

    /// Grant the daily rewarded-ad diamond payout when under the cap.
    ///
    /// # Errors
    /// When ledger refresh fails.
    pub fn record_rewarded_ad(&mut self, today: &str, tx_id: &str) -> Result<bool, String> {
        if !self.can_watch_rewarded_ad(today) {
            return Ok(false);
        }
        let count = if self.last_rewarded_ad_date.as_deref() == Some(today) {
            self.rewarded_ads_today.saturating_add(1)
        } else {
            1
        };
        self.records.push(earn_tx(tx_id, 10, "ad"));
        self.last_rewarded_ad_date = Some(today.to_owned());
        self.rewarded_ads_today = count;
        self.refresh_from_records()?;
        Ok(true)
    }

    #[must_use]
    pub fn to_persist_json(&self) -> String {
        json!({
            "state": {
                "records": self.records.iter().map(crate::records::to_wire).collect::<Vec<_>>(),
                "balance": self.balance,
                "totalEarned": self.total_earned,
                "totalSpent": self.total_spent,
                "lastRewardedAdDate": self.last_rewarded_ad_date,
                "rewardedAdsToday": self.rewarded_ads_today,
                "owned": self.owned.to_persist_map(),
                "equipped": {
                    "playerColor": self.equipped.player_color,
                    "playerShape": self.equipped.player_shape,
                    "playerTrail": self.equipped.player_trail,
                    "playerGlow": self.equipped.player_glow,
                    "enemyTheme": self.equipped.enemy_theme,
                    "backgroundTheme": self.equipped.background_theme,
                },
                "processedGrants": self.processed_grants,
            },
            "version": 0
        })
        .to_string()
    }

    /// Load a Zustand `evade-commerce` blob (or bare state).
    ///
    /// Records drive ledger totals and cosmetics when present. Local snapshot fields
    /// (`balance` / `totalEarned` / `totalSpent` / `owned` / `equipped` / `processedGrants`)
    /// gap-fill exactly like today's JS hydrate when records are empty or incomplete.
    ///
    /// # Errors
    /// When JSON or sync records are invalid.
    pub fn from_persist_json(json: &str) -> Result<Self, String> {
        let root: Value = serde_json::from_str(json).map_err(|e| e.to_string())?;
        let state = root.get("state").unwrap_or(&root);
        let mut commerce = Self::default();
        if let Some(rows) = state.get("records").and_then(Value::as_array) {
            for row in rows {
                commerce.records.push(crate::records::from_wire(row)?);
            }
        }
        let snapshot = PersistSnapshot::from_state(state);
        commerce.last_rewarded_ad_date = state
            .get("lastRewardedAdDate")
            .and_then(Value::as_str)
            .map(str::to_owned);
        commerce.rewarded_ads_today = state
            .get("rewardedAdsToday")
            .and_then(Value::as_u64)
            .and_then(|n| u32::try_from(n).ok())
            .unwrap_or(0);
        commerce.refresh_from_records()?;
        commerce.gap_fill_from_snapshot(&snapshot);
        Ok(commerce)
    }

    /// Keep JSON balance/grants/cosmetics when records alone would drop them (JS hydrate parity).
    fn gap_fill_from_snapshot(&mut self, snapshot: &PersistSnapshot) {
        if self.balance == 0 {
            if let Some(balance) = snapshot.balance {
                self.balance = balance;
            }
            if let Some(earned) = snapshot.total_earned {
                self.total_earned = earned;
            }
            if let Some(spent) = snapshot.total_spent {
                self.total_spent = spent;
            }
        }
        for grant in &snapshot.processed_grants {
            if !self.processed_grants.iter().any(|id| id == grant) {
                self.processed_grants.push(grant.clone());
            }
        }
        if let Some(owned) = &snapshot.owned {
            merge_owned(&mut self.owned, owned);
        }
        if let Some(equipped) = &snapshot.equipped {
            apply_equipped_gap(&mut self.equipped, &self.owned, equipped);
        }
    }
}

/// Local Zustand snapshot fields used to gap-fill after a records refresh.
struct PersistSnapshot {
    balance: Option<i64>,
    total_earned: Option<i64>,
    total_spent: Option<i64>,
    processed_grants: Vec<String>,
    owned: Option<OwnedCosmetics>,
    equipped: Option<EquippedCosmetics>,
}

impl PersistSnapshot {
    fn from_state(state: &Value) -> Self {
        Self {
            balance: i64_field(state, "balance"),
            total_earned: i64_field(state, "totalEarned"),
            total_spent: i64_field(state, "totalSpent"),
            processed_grants: string_list(state.get("processedGrants")),
            owned: owned_from_value(state.get("owned")),
            equipped: equipped_from_value(state.get("equipped")),
        }
    }
}

struct RestoredCosmetics {
    owned: OwnedCosmetics,
    equipped: EquippedCosmetics,
}

fn restore_cosmetics(records: &[Record]) -> RestoredCosmetics {
    let mut owned = OwnedCosmetics::default();
    let mut equipped = EquippedCosmetics::default();
    for category in CosmeticCategory::ALL {
        let key = category.wire_name();
        let mut set: BTreeSet<String> = owned.list(category).iter().cloned().collect();
        for item in cosmetics::items(category) {
            let id = format!("owned:{key}:{}", item.id);
            if records.iter().any(|r| r.id == id && !r.deleted) {
                set.insert(item.id);
            }
        }
        *owned.list_mut(category) = set.into_iter().collect();
        if let Some(value) =
            equipped_payload(records, key).filter(|value| owned.list(category).contains(value))
        {
            set_equipped(&mut equipped, category, value);
        }
    }
    RestoredCosmetics { owned, equipped }
}

fn equipped_payload(records: &[Record], category: &str) -> Option<String> {
    let entry = records
        .iter()
        .find(|r| r.id == format!("equipped:{category}") && !r.deleted)?;
    serde_json::from_str::<String>(&entry.payload).ok()
}

fn set_equipped(equipped: &mut EquippedCosmetics, category: CosmeticCategory, value: String) {
    match category {
        CosmeticCategory::PlayerColor => equipped.player_color = value,
        CosmeticCategory::PlayerShape => equipped.player_shape = value,
        CosmeticCategory::PlayerTrail => equipped.player_trail = value,
        CosmeticCategory::PlayerGlow => equipped.player_glow = value,
        CosmeticCategory::EnemyTheme => equipped.enemy_theme = value,
        CosmeticCategory::BackgroundTheme => equipped.background_theme = value,
    }
}

fn next_timestamp(records: &[Record], now_ms: u64) -> u64 {
    records
        .iter()
        .map(|r| r.updated_at_ms.saturating_add(1))
        .fold(now_ms, u64::max)
}

fn valid_amount(amount: i64) -> bool {
    amount > 0 && amount <= 9_007_199_254_740_991
}

fn i64_field(value: &Value, key: &str) -> Option<i64> {
    value.get(key).and_then(Value::as_i64)
}

fn string_list(value: Option<&Value>) -> Vec<String> {
    value
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
        .map(str::to_owned)
        .collect()
}

fn owned_from_value(value: Option<&Value>) -> Option<OwnedCosmetics> {
    let map = value?.as_object()?;
    Some(OwnedCosmetics {
        player_color: string_list(map.get("playerColor")),
        player_shape: string_list(map.get("playerShape")),
        player_trail: string_list(map.get("playerTrail")),
        player_glow: string_list(map.get("playerGlow")),
        enemy_theme: string_list(map.get("enemyTheme")),
        background_theme: string_list(map.get("backgroundTheme")),
    })
}

fn equipped_from_value(value: Option<&Value>) -> Option<EquippedCosmetics> {
    let map = value?.as_object()?;
    Some(EquippedCosmetics {
        player_color: map
            .get("playerColor")
            .and_then(Value::as_str)
            .unwrap_or_else(|| cosmetics::default_owned(CosmeticCategory::PlayerColor))
            .to_owned(),
        player_shape: map
            .get("playerShape")
            .and_then(Value::as_str)
            .unwrap_or_else(|| cosmetics::default_owned(CosmeticCategory::PlayerShape))
            .to_owned(),
        player_trail: map
            .get("playerTrail")
            .and_then(Value::as_str)
            .unwrap_or_else(|| cosmetics::default_owned(CosmeticCategory::PlayerTrail))
            .to_owned(),
        player_glow: map
            .get("playerGlow")
            .and_then(Value::as_str)
            .unwrap_or_else(|| cosmetics::default_owned(CosmeticCategory::PlayerGlow))
            .to_owned(),
        enemy_theme: map
            .get("enemyTheme")
            .and_then(Value::as_str)
            .unwrap_or_else(|| cosmetics::default_owned(CosmeticCategory::EnemyTheme))
            .to_owned(),
        background_theme: map
            .get("backgroundTheme")
            .and_then(Value::as_str)
            .unwrap_or_else(|| cosmetics::default_owned(CosmeticCategory::BackgroundTheme))
            .to_owned(),
    })
}

fn merge_owned(target: &mut OwnedCosmetics, extra: &OwnedCosmetics) {
    for category in CosmeticCategory::ALL {
        let mut set: BTreeSet<String> = target.list(category).iter().cloned().collect();
        for id in extra.list(category) {
            set.insert(id.clone());
        }
        *target.list_mut(category) = set.into_iter().collect();
    }
}

fn apply_equipped_gap(equipped: &mut EquippedCosmetics, owned: &OwnedCosmetics, from: &EquippedCosmetics) {
    for category in CosmeticCategory::ALL {
        let value = match category {
            CosmeticCategory::PlayerColor => &from.player_color,
            CosmeticCategory::PlayerShape => &from.player_shape,
            CosmeticCategory::PlayerTrail => &from.player_trail,
            CosmeticCategory::PlayerGlow => &from.player_glow,
            CosmeticCategory::EnemyTheme => &from.enemy_theme,
            CosmeticCategory::BackgroundTheme => &from.background_theme,
        };
        if owned.list(category).iter().any(|id| id == value) {
            set_equipped(equipped, category, value.clone());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn duplicate_grants_and_cosmetic_buy_commit_together() {
        let mut state = CommerceState::default();
        assert_eq!(state.apply_purchase_grant("grant-1", 100), Ok(100));
        assert_eq!(state.apply_purchase_grant("grant-1", 100), Ok(0));
        assert_eq!(state.balance, 100);
        assert_eq!(state.processed_grants, vec!["grant-1".to_owned()]);
        assert!(state.add_shards(500, "score", "tx:score-1").is_ok());
        assert_eq!(
            state.buy_cosmetic(CosmeticCategory::PlayerColor, "cyan", "tx:buy-cyan", 2_000),
            Ok(true)
        );
        assert!(state.is_owned(CosmeticCategory::PlayerColor, "cyan"));
        assert_eq!(state.equipped.player_color, "cyan");
        assert_eq!(state.balance, 500);
        assert_eq!(
            state.buy_cosmetic(CosmeticCategory::PlayerColor, "cyan", "tx:buy-2", 3_000),
            Ok(false)
        );
    }

    #[test]
    fn ledger_merge_keeps_independent_earns_and_dedupes_purchases() {
        let mut a = CommerceState::default();
        let mut b = CommerceState::default();
        assert_eq!(a.apply_purchase_grant("same-payment", 100), Ok(100));
        assert_eq!(b.apply_purchase_grant("same-payment", 100), Ok(100));
        assert!(a.add_shards(7, "score", "tx:a").is_ok());
        assert!(b.add_shards(9, "score", "tx:b").is_ok());
        assert!(a.merge_records(b.records.clone()).is_ok());
        assert!(a.merge_records(b.records).is_ok());
        assert_eq!(a.balance, 116);
        assert_eq!(a.apply_purchase_grant("same-payment", 100), Ok(0));
        assert_eq!(a.balance, 116);
    }

    #[test]
    fn newer_cosmetic_tombstone_resets_equipment_without_changing_shards() {
        let mut state = CommerceState::default();
        assert!(
            state
                .merge_records(vec![
                    live("owned:playerColor:cyan", 100, "true"),
                    value_record("equipped:playerColor", &json!("cyan"), 100),
                ])
                .is_ok()
        );
        assert!(state.is_owned(CosmeticCategory::PlayerColor, "cyan"));
        assert!(
            state
                .merge_records(vec![crate::records::tombstone("owned:playerColor:cyan", 200)])
                .is_ok()
        );
        assert!(!state.is_owned(CosmeticCategory::PlayerColor, "cyan"));
        assert_eq!(state.equipped.player_color, "green");
        assert_eq!(state.balance, 0);
    }

    #[test]
    fn purchase_beats_known_ownership_tombstone_with_future_clock() {
        let mut state = CommerceState::default();
        assert!(state.add_shards(500, "score", "tx:score").is_ok());
        assert!(
            state
                .merge_records(vec![crate::records::tombstone("owned:playerColor:cyan", 60_000)])
                .is_ok()
        );
        assert_eq!(
            state.buy_cosmetic(CosmeticCategory::PlayerColor, "cyan", "tx:buy", 1),
            Ok(true)
        );
        let records = state.records.clone();
        assert!(state.merge_records(records).is_ok());
        assert!(state.is_owned(CosmeticCategory::PlayerColor, "cyan"));
    }

    #[test]
    fn persist_json_uses_updated_at_wire_shape() {
        let mut state = CommerceState::default();
        assert!(state.add_shards(7, "score", "tx:1").is_ok());
        let json = state.to_persist_json();
        assert!(json.contains("\"updated_at\""));
        assert!(!json.contains("updated_at_ms"));
        let restored = CommerceState::from_persist_json(&json);
        assert_eq!(restored.map(|s| s.balance), Ok(7));
    }

    #[test]
    fn gap_fill_keeps_json_balance_grants_and_cosmetics_without_records() {
        let json = r#"{"state":{"records":[],"balance":250,"totalEarned":300,"totalSpent":50,"processedGrants":["pay-1"],"owned":{"playerColor":["green","cyan"],"playerShape":["circle"],"playerTrail":["none"],"playerGlow":["none"],"enemyTheme":["classic"],"backgroundTheme":["dark"]},"equipped":{"playerColor":"cyan","playerShape":"circle","playerTrail":"none","playerGlow":"none","enemyTheme":"classic","backgroundTheme":"dark"}},"version":0}"#;
        let parsed = CommerceState::from_persist_json(json);
        assert!(parsed.is_ok());
        let mut state = parsed.unwrap_or_default();
        assert_eq!(state.balance, 250);
        assert_eq!(state.total_earned, 300);
        assert_eq!(state.total_spent, 50);
        assert_eq!(state.processed_grants, vec!["pay-1".to_owned()]);
        assert!(state.is_owned(CosmeticCategory::PlayerColor, "cyan"));
        assert_eq!(state.equipped.player_color, "cyan");
        assert_eq!(state.apply_purchase_grant("pay-1", 100), Ok(0));
    }

    #[test]
    fn equip_item_surfaces_ledger_ok() {
        let mut state = CommerceState::default();
        assert!(
            state
                .merge_records(vec![live("owned:playerColor:cyan", 1, "true")])
                .is_ok()
        );
        assert_eq!(
            state.equip_item(CosmeticCategory::PlayerColor, "cyan", 2),
            Ok(true)
        );
        assert_eq!(state.equipped.player_color, "cyan");
        assert_eq!(
            state.equip_item(CosmeticCategory::PlayerColor, "gold", 3),
            Ok(false)
        );
    }

    #[test]
    fn sync_ts_firestore_fixture_loads_byte_compatible_payloads() {
        let raw = include_str!("fixtures/sync_ts_records.json");
        let rows: Vec<Value> = serde_json::from_str(raw).unwrap_or_default();
        assert_ne!(rows.len(), 0);
        let mut commerce = CommerceState::default();
        for row in &rows {
            let parsed = crate::records::from_wire(row);
            assert!(parsed.is_ok(), "{row}");
            if let Ok(record) = parsed {
                commerce.records.push(record);
            }
        }
        assert!(commerce.refresh_from_records().is_ok());
        assert_eq!(commerce.balance, 100);
        assert!(commerce.owned.player_color.iter().any(|c| c == "cyan"));
        assert_eq!(commerce.equipped.player_color, "cyan");

        let settings =
            crate::progress::apply_settings(&commerce.records, &crate::progress::Settings::default());
        assert!(!settings.music_enabled);
        assert_eq!(settings.handedness, "left");
        let scores = crate::progress::scores_from_records(&commerce.records);
        assert_eq!(scores.first().map(|s| s.score), Some(2500));

        let remote = commerce.records.clone();
        assert!(commerce.merge_records(remote).is_ok());
        assert_eq!(commerce.balance, 100);
    }
}
