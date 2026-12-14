//! One-shot `AsyncStorage` → native [`AppData`] migrator. Pure: the shell reads keys and writes the JSON file.

use app_kit::flags::Flags;
use app_kit::machine::MonetizationState;
use app_kit::products::{Entitlement, ProductKind};
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::commerce::CommerceState;
use crate::progress::{HighscoreEntry, Settings, scores_from_records};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default, uniffi::Record)]
#[serde(rename_all = "camelCase", default)]
pub struct AppData {
    pub commerce: CommerceState,
    pub settings: Settings,
    pub highscores: Vec<HighscoreEntry>,
    /// Set after a successful v1 migration so the shell does not run it again.
    pub migration_v1_done: bool,
}

/// Raw `AsyncStorage` string values keyed the same as today's Zustand persist names.
#[derive(Debug, Clone, Default, uniffi::Record)]
pub struct LegacyKeys {
    pub commerce: Option<String>,
    pub settings: Option<String>,
    pub highscores: Option<String>,
    pub purchases: Option<String>,
    pub run_ad_policy: Option<String>,
}

#[derive(Debug, Clone, PartialEq, uniffi::Record)]
pub struct MigrationResult {
    pub data: AppData,
    pub monetization: MonetizationState,
    pub ran: bool,
    /// Present-but-unparseable legacy keys. Migration stays incomplete so the next launch retries.
    pub warnings: Vec<String>,
}

/// Detect legacy: no native file yet (`native_exists == false`) and at least one commerce/settings blob.
#[must_use]
pub fn should_migrate(native_exists: bool, legacy: &LegacyKeys) -> bool {
    !native_exists && (legacy.commerce.is_some() || legacy.settings.is_some())
}

/// Unwrap Zustand `{ state, version }` or accept a bare state object.
#[must_use]
pub fn unwrap_zustand(json: &str) -> Option<Value> {
    let root: Value = serde_json::from_str(json).ok()?;
    if let Some(state) = root.get("state") {
        return Some(state.clone());
    }
    Some(root)
}

/// Build [`AppData`] + kit monetization from legacy keys. Idempotent when `migration_v1_done` is already set.
///
/// A present legacy key that fails to parse leaves that slice untouched, records a warning, and does
/// **not** set `migration_v1_done` so the next launch retries. Monetization is rebuilt from legacy
/// only when this call actually migrates (`ran: true`).
#[must_use]
pub fn migrate(legacy: &LegacyKeys, native: Option<&AppData>, flags: Flags) -> MigrationResult {
    if let Some(existing) = native.filter(|data| data.migration_v1_done) {
        return MigrationResult {
            data: existing.clone(),
            monetization: MonetizationState::new(flags),
            ran: false,
            warnings: Vec::new(),
        };
    }
    let mut data = native.cloned().unwrap_or_default();
    let warnings = apply_legacy_slices(legacy, &mut data);
    if warnings.is_empty() {
        data.migration_v1_done = true;
    }
    MigrationResult {
        monetization: monetization_from_legacy(legacy, &flags),
        data,
        ran: true,
        warnings,
    }
}

fn apply_legacy_slices(legacy: &LegacyKeys, data: &mut AppData) -> Vec<String> {
    let mut warnings = Vec::new();
    if let Some(json) = &legacy.commerce {
        match CommerceState::from_persist_json(json) {
            Ok(commerce) => data.commerce = commerce,
            Err(err) => warnings.push(format!("evade-commerce: {err}")),
        }
    }
    if let Some(json) = &legacy.settings {
        if let Some(settings) = settings_from_legacy(json) {
            data.settings = settings;
        } else {
            warnings.push("evade-settings: parse failed".into());
        }
    }
    if let Some(json) = &legacy.highscores {
        if let Some(scores) = highscores_from_legacy(json) {
            data.highscores = scores;
        } else {
            warnings.push("evade-highscores: parse failed".into());
        }
    }
    if data.highscores.is_empty() {
        data.highscores = scores_from_records(&data.commerce.records);
    }
    data.settings = crate::progress::apply_settings(&data.commerce.records, &data.settings);
    warnings
}

fn settings_from_legacy(json: &str) -> Option<Settings> {
    let state = unwrap_zustand(json)?;
    Some(Settings {
        appearance: str_field(&state, "appearance").unwrap_or_else(|| "dark".into()),
        handedness: str_field(&state, "handedness").unwrap_or_else(|| "right".into()),
        music_enabled: bool_field(&state, "musicEnabled").unwrap_or(true),
        soundtrack: str_field(&state, "soundtrack").unwrap_or_else(|| "level-1".into()),
        sfx_enabled: bool_field(&state, "sfxEnabled").unwrap_or(true),
        haptics_enabled: bool_field(&state, "hapticsEnabled").unwrap_or(true),
        has_seen_tutorial: bool_field(&state, "hasSeenTutorial").unwrap_or(false),
        shake_feedback_enabled: bool_field(&state, "shakeFeedbackEnabled").unwrap_or(true),
        tracking_explained: bool_field(&state, "trackingExplained").unwrap_or(false),
        tracking_deferred: bool_field(&state, "trackingDeferred").unwrap_or(false),
    })
}

/// One bad row is skipped; a corrupt outer blob returns `None` (migration parse failure).
fn highscores_from_legacy(json: &str) -> Option<Vec<HighscoreEntry>> {
    let state = unwrap_zustand(json)?;
    let rows = state.get("scores")?.as_array()?;
    let mut scores = Vec::new();
    for row in rows {
        let Some(score) = row.get("score").and_then(Value::as_i64).filter(|n| *n >= 0) else {
            continue;
        };
        let Some(date) = row.get("date").and_then(Value::as_str).filter(|d| !d.is_empty()) else {
            continue;
        };
        scores.push(HighscoreEntry {
            score,
            date: date.to_owned(),
        });
    }
    scores.sort_by_key(|entry| std::cmp::Reverse(entry.score));
    scores.truncate(crate::progress::MAX_SCORES);
    Some(scores)
}

fn monetization_from_legacy(legacy: &LegacyKeys, flags: &Flags) -> MonetizationState {
    let mut state = MonetizationState::new(flags.clone());
    if let Some(json) = &legacy.run_ad_policy {
        apply_ad_policy(&mut state, json);
    }
    if let Some(json) = &legacy.purchases {
        apply_purchases(&mut state, json);
    }
    state
}

fn apply_ad_policy(state: &mut MonetizationState, json: &str) {
    let Some(root) = unwrap_zustand(json) else {
        return;
    };
    let policy = root.get("policy").unwrap_or(&root);
    state.session = u32_field(policy, "sessions").unwrap_or(state.session);
    state.tasks_completed = u32_field(policy, "runs").unwrap_or(state.tasks_completed);
    let shown = u32_field(policy, "shown").unwrap_or(0);
    let millis = policy.get("lastShown").and_then(Value::as_u64).unwrap_or(0);
    let seconds = i64::try_from(millis / 1000).unwrap_or(0);
    if shown > 0 && seconds > 0 {
        state.interstitials_shown_s = vec![seconds; usize::try_from(shown).unwrap_or(0)];
        state.last_full_screen_s = Some(seconds);
    }
    if bool_field(policy, "ratingRequested").unwrap_or(false) {
        state.rating_prompted_version = Some("migrated".into());
    }
}

fn apply_purchases(state: &mut MonetizationState, json: &str) {
    let Some(root) = unwrap_zustand(json) else {
        return;
    };
    if bool_field(&root, "adsRemoved").unwrap_or(false) {
        state.entitlement = Entitlement {
            remove_ads: true,
            pro: false,
            source: Some(ProductKind::RemoveAds),
            expires_at: None,
        };
    }
}

fn str_field(value: &Value, key: &str) -> Option<String> {
    value.get(key).and_then(Value::as_str).map(str::to_owned)
}

fn bool_field(value: &Value, key: &str) -> Option<bool> {
    value.get(key).and_then(Value::as_bool)
}

fn u32_field(value: &Value, key: &str) -> Option<u32> {
    value
        .get(key)
        .and_then(Value::as_u64)
        .and_then(|n| u32::try_from(n).ok())
}

#[must_use]
pub fn data_to_json(data: &AppData) -> String {
    serde_json::to_string(data).unwrap_or_else(|_| "{}".into())
}

#[must_use]
pub fn data_from_json(json: &str) -> AppData {
    serde_json::from_str(json).unwrap_or_default()
}

#[cfg(test)]
mod migrate_tests {
    use super::*;
    use crate::evade;

    #[test]
    fn empty_install_gives_defaults() {
        let result = migrate(&LegacyKeys::default(), None, evade::default_flags());
        assert!(result.ran);
        assert_eq!(result.warnings, Vec::<String>::new());
        assert_eq!(result.data.commerce.balance, 0);
        assert_eq!(result.data.settings.handedness, "right");
        assert_eq!(result.data.highscores, []);
        assert!(result.data.migration_v1_done);
        assert!(!result.monetization.entitlement.remove_ads);
    }

    #[test]
    fn commerce_fixture_restores_balance_and_grants() {
        let commerce = r#"{"state":{"records":[{"id":"tx:purchase:g1","updated_at":0,"deleted":false,"payload":"{\"amount\":100,\"kind\":\"purchase\",\"grant\":\"g1\"}"}],"balance":100,"totalEarned":100,"totalSpent":0,"lastRewardedAdDate":null,"rewardedAdsToday":0,"owned":{"playerColor":["green"],"playerShape":["circle"],"playerTrail":["none"],"playerGlow":["none"],"enemyTheme":["classic"],"backgroundTheme":["dark"]},"equipped":{"playerColor":"green","playerShape":"circle","playerTrail":"none","playerGlow":"none","enemyTheme":"classic","backgroundTheme":"dark"},"processedGrants":["g1"]},"version":0}"#;
        let legacy = LegacyKeys {
            commerce: Some(commerce.into()),
            ..LegacyKeys::default()
        };
        let result = migrate(&legacy, None, evade::default_flags());
        assert_eq!(result.data.commerce.balance, 100);
        assert_eq!(result.data.commerce.processed_grants, vec!["g1".to_owned()]);
    }

    #[test]
    fn settings_and_highscores_partials_and_purchases() {
        let legacy = LegacyKeys {
            settings: Some(
                r#"{"state":{"appearance":"light","handedness":"left","musicEnabled":false,"soundtrack":"level-2","sfxEnabled":true,"hapticsEnabled":true,"hasSeenTutorial":true,"shakeFeedbackEnabled":true,"trackingExplained":false,"trackingDeferred":false},"version":0}"#.into(),
            ),
            highscores: Some(
                r#"{"state":{"scores":[{"score":42,"date":"2026-01-01T00:00:00.000Z"},{"score":10,"date":"2026-01-02T00:00:00.000Z"}]},"version":0}"#.into(),
            ),
            purchases: Some(r#"{"state":{"adsRemoved":true,"purchaseDate":"2026-01-01"},"version":0}"#.into()),
            run_ad_policy: Some(
                r#"{"state":{"policy":{"sessions":3,"runs":5,"day":"2026-12-11","shown":2,"lastShown":1000000,"ratingRequested":true}},"version":0}"#.into(),
            ),
            ..LegacyKeys::default()
        };
        assert!(should_migrate(false, &legacy));
        assert!(!should_migrate(true, &legacy));
        let result = migrate(&legacy, None, evade::default_flags());
        assert_eq!(result.data.settings.handedness, "left");
        assert!(!result.data.settings.music_enabled);
        assert_eq!(result.data.highscores.len(), 2);
        assert_eq!(result.data.highscores.first().map(|s| s.score), Some(42));
        assert!(result.monetization.entitlement.remove_ads);
        assert_eq!(result.monetization.session, 3);
        assert_eq!(result.monetization.tasks_completed, 5);
        assert_eq!(result.monetization.interstitials_shown_s.len(), 2);
    }

    #[test]
    fn second_launch_is_idempotent_and_skips_legacy_monetization() {
        let legacy = LegacyKeys {
            settings: Some(
                r#"{"state":{"handedness":"left","appearance":"dark","musicEnabled":true,"soundtrack":"level-1","sfxEnabled":true,"hapticsEnabled":true,"hasSeenTutorial":false,"shakeFeedbackEnabled":true,"trackingExplained":false,"trackingDeferred":false},"version":0}"#.into(),
            ),
            purchases: Some(r#"{"state":{"adsRemoved":true},"version":0}"#.into()),
            run_ad_policy: Some(
                r#"{"state":{"policy":{"sessions":9,"runs":9,"shown":4,"lastShown":2000000}},"version":0}"#.into(),
            ),
            ..LegacyKeys::default()
        };
        let first = migrate(&legacy, None, evade::default_flags());
        assert!(first.monetization.entitlement.remove_ads);
        let second = migrate(&legacy, Some(&first.data), evade::default_flags());
        assert!(!second.ran);
        assert_eq!(second.warnings, Vec::<String>::new());
        assert_eq!(second.data.settings.handedness, "left");
        assert!(!second.monetization.entitlement.remove_ads);
        assert_eq!(second.monetization.session, 0);
        assert_eq!(second.monetization.interstitials_shown_s, Vec::<i64>::new());
    }

    #[test]
    fn parse_failure_keeps_legacy_and_does_not_mark_done() {
        let legacy = LegacyKeys {
            commerce: Some("{not-json".into()),
            settings: Some(
                r#"{"state":{"handedness":"left","appearance":"dark","musicEnabled":true,"soundtrack":"level-1","sfxEnabled":true,"hapticsEnabled":true,"hasSeenTutorial":false,"shakeFeedbackEnabled":true,"trackingExplained":false,"trackingDeferred":false},"version":0}"#.into(),
            ),
            ..LegacyKeys::default()
        };
        let first = migrate(&legacy, None, evade::default_flags());
        assert!(first.ran);
        assert!(!first.data.migration_v1_done);
        assert_eq!(first.data.commerce.balance, 0);
        assert_eq!(first.data.settings.handedness, "left");
        assert!(first.warnings.iter().any(|w| w.starts_with("evade-commerce:")));

        let fixed = LegacyKeys {
            commerce: Some(
                r#"{"state":{"records":[],"balance":42,"totalEarned":42,"totalSpent":0,"processedGrants":["g"],"owned":{"playerColor":["green","cyan"],"playerShape":["circle"],"playerTrail":["none"],"playerGlow":["none"],"enemyTheme":["classic"],"backgroundTheme":["dark"]},"equipped":{"playerColor":"cyan","playerShape":"circle","playerTrail":"none","playerGlow":"none","enemyTheme":"classic","backgroundTheme":"dark"}},"version":0}"#.into(),
            ),
            settings: legacy.settings.clone(),
            ..LegacyKeys::default()
        };
        let second = migrate(&fixed, Some(&first.data), evade::default_flags());
        assert!(second.data.migration_v1_done);
        assert_eq!(second.data.commerce.balance, 42);
        assert!(second.data.commerce.processed_grants.contains(&"g".into()));
        assert!(
            second
                .data
                .commerce
                .is_owned(crate::cosmetics::CosmeticCategory::PlayerColor, "cyan")
        );
    }

    #[test]
    fn one_bad_highscore_row_is_skipped() {
        let legacy = LegacyKeys {
            highscores: Some(
                r#"{"state":{"scores":[{"score":99,"date":"2026-01-01T00:00:00.000Z"},{"score":-1,"date":"bad"},{"date":"no-score"},{"score":50,"date":"2026-01-02T00:00:00.000Z"}]},"version":0}"#.into(),
            ),
            ..LegacyKeys::default()
        };
        let result = migrate(&legacy, None, evade::default_flags());
        assert!(result.data.migration_v1_done);
        assert_eq!(result.warnings, Vec::<String>::new());
        assert_eq!(result.data.highscores.len(), 2);
        assert_eq!(result.data.highscores.first().map(|s| s.score), Some(99));
    }
}
