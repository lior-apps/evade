//! High scores and settings mirrored into sync records (`score:*`, `setting:*`).

use app_kit::sync::Record;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::records::{tombstone, value_record};

pub const MAX_SCORES: usize = 10;

pub const SETTING_KEYS: [&str; 6] = [
    "handedness",
    "musicEnabled",
    "soundtrack",
    "sfxEnabled",
    "hapticsEnabled",
    "hasSeenTutorial",
];

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, uniffi::Record)]
pub struct HighscoreEntry {
    pub score: i64,
    pub date: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, uniffi::Record)]
#[serde(rename_all = "camelCase", default)]
#[expect(
    clippy::struct_excessive_bools,
    reason = "mirrors today's settings store fields"
)]
pub struct Settings {
    pub appearance: String,
    pub handedness: String,
    pub music_enabled: bool,
    pub soundtrack: String,
    pub sfx_enabled: bool,
    pub haptics_enabled: bool,
    pub has_seen_tutorial: bool,
    pub shake_feedback_enabled: bool,
    pub tracking_explained: bool,
    pub tracking_deferred: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            appearance: "dark".to_owned(),
            handedness: "right".to_owned(),
            music_enabled: true,
            soundtrack: "level-1".to_owned(),
            sfx_enabled: true,
            haptics_enabled: true,
            has_seen_tutorial: false,
            shake_feedback_enabled: true,
            tracking_explained: false,
            tracking_deferred: false,
        }
    }
}

/// Parse a live `score:*` payload.
///
/// # Errors
/// When the payload is not a non-negative integer score with a date string.
pub fn read_score(payload: &str) -> Result<HighscoreEntry, String> {
    let value: Value = serde_json::from_str(payload).map_err(|_| "Invalid saved score")?;
    let score = value
        .get("score")
        .and_then(Value::as_i64)
        .filter(|n| *n >= 0)
        .ok_or("Invalid saved score")?;
    let date = value
        .get("date")
        .and_then(Value::as_str)
        .filter(|d| !d.is_empty())
        .ok_or("Invalid saved score")?
        .to_owned();
    Ok(HighscoreEntry { score, date })
}

#[must_use]
pub fn scores_from_records(records: &[Record]) -> Vec<HighscoreEntry> {
    let mut scores: Vec<HighscoreEntry> = records
        .iter()
        .filter(|r| r.id.starts_with("score:") && !r.deleted)
        .filter_map(|r| read_score(&r.payload).ok())
        .collect();
    scores.sort_by_key(|entry| std::cmp::Reverse(entry.score));
    scores.truncate(MAX_SCORES);
    scores
}

#[must_use]
pub fn score_record(entry: &HighscoreEntry, updated_at_ms: u64) -> Record {
    value_record(
        format!("score:{}:{}", entry.date, entry.score),
        &json!({ "score": entry.score, "date": entry.date }),
        updated_at_ms,
    )
}

#[must_use]
pub fn add_score(scores: &[HighscoreEntry], score: i64, date_iso: &str) -> Vec<HighscoreEntry> {
    if score < 0 {
        return scores.to_vec();
    }
    let mut next = scores.to_vec();
    next.push(HighscoreEntry {
        score,
        date: date_iso.to_owned(),
    });
    next.sort_by_key(|entry| std::cmp::Reverse(entry.score));
    next.truncate(MAX_SCORES);
    next
}

/// Apply settings from records; a tombstone restores the default for that key.
#[must_use]
pub fn apply_settings(records: &[Record], current: &Settings) -> Settings {
    let mut settings = current.clone();
    let defaults = Settings::default();
    for key in SETTING_KEYS {
        let id = format!("setting:{key}");
        let Some(entry) = records
            .iter()
            .filter(|r| r.id == id)
            .max_by_key(|r| r.updated_at_ms)
        else {
            continue;
        };
        if entry.deleted {
            set_setting(&mut settings, key, default_value(&defaults, key));
            continue;
        }
        if let Some(value) = setting_value(entry, key) {
            set_setting(&mut settings, key, value);
        }
    }
    settings
}

fn default_value(defaults: &Settings, key: &str) -> Value {
    match key {
        "handedness" => Value::String(defaults.handedness.clone()),
        "soundtrack" => Value::String(defaults.soundtrack.clone()),
        "musicEnabled" => Value::Bool(defaults.music_enabled),
        "sfxEnabled" => Value::Bool(defaults.sfx_enabled),
        "hapticsEnabled" => Value::Bool(defaults.haptics_enabled),
        "hasSeenTutorial" => Value::Bool(defaults.has_seen_tutorial),
        _ => Value::Null,
    }
}

fn setting_value(entry: &Record, key: &str) -> Option<Value> {
    let value: Value = serde_json::from_str(&entry.payload).ok()?;
    match key {
        "handedness" => value
            .as_str()
            .filter(|v| *v == "left" || *v == "right")
            .map(|v| Value::String(v.to_owned())),
        "soundtrack" => value
            .as_str()
            .filter(is_soundtrack)
            .map(|v| Value::String(v.to_owned())),
        "musicEnabled" | "sfxEnabled" | "hapticsEnabled" | "hasSeenTutorial" => {
            value.as_bool().map(Value::Bool)
        }
        _ => None,
    }
}

fn is_soundtrack(id: &&str) -> bool {
    matches!(*id, "level-1" | "level-2" | "level-3")
}

fn set_setting(settings: &mut Settings, key: &str, value: Value) {
    match key {
        "handedness" => {
            if let Some(v) = value.as_str() {
                settings.handedness.clear();
                settings.handedness.push_str(v);
            }
        }
        "soundtrack" => {
            if let Some(v) = value.as_str() {
                settings.soundtrack.clear();
                settings.soundtrack.push_str(v);
            }
        }
        "musicEnabled" => settings.music_enabled = value.as_bool().unwrap_or(settings.music_enabled),
        "sfxEnabled" => settings.sfx_enabled = value.as_bool().unwrap_or(settings.sfx_enabled),
        "hapticsEnabled" => {
            settings.haptics_enabled = value.as_bool().unwrap_or(settings.haptics_enabled);
        }
        "hasSeenTutorial" => {
            settings.has_seen_tutorial = value.as_bool().unwrap_or(settings.has_seen_tutorial);
        }
        _ => {}
    }
}

#[must_use]
pub fn setting_record(key: &str, value: &Value, updated_at_ms: u64) -> Record {
    value_record(format!("setting:{key}"), value, updated_at_ms)
}

/// Ensure each live setting and high score has a sync record (JS `captureProgress` parity).
#[must_use]
pub fn capture_progress(
    records: &[Record],
    settings: &Settings,
    scores: &[HighscoreEntry],
    now_ms: u64,
) -> Vec<Record> {
    let defaults = Settings::default();
    let mut additions = Vec::new();
    for key in SETTING_KEYS {
        let id = format!("setting:{key}");
        if records.iter().any(|r| r.id == id) {
            continue;
        }
        let value = current_setting_value(settings, key);
        let stamp = if value == default_value(&defaults, key) {
            0
        } else {
            now_ms
        };
        additions.push(setting_record(key, &value, stamp));
    }
    for entry in scores {
        let id = format!("score:{}:{}", entry.date, entry.score);
        if records.iter().any(|r| r.id == id) {
            continue;
        }
        additions.push(score_record(entry, now_ms));
    }
    additions
}

fn current_setting_value(settings: &Settings, key: &str) -> Value {
    match key {
        "handedness" => Value::String(settings.handedness.clone()),
        "soundtrack" => Value::String(settings.soundtrack.clone()),
        "musicEnabled" => Value::Bool(settings.music_enabled),
        "sfxEnabled" => Value::Bool(settings.sfx_enabled),
        "hapticsEnabled" => Value::Bool(settings.haptics_enabled),
        "hasSeenTutorial" => Value::Bool(settings.has_seen_tutorial),
        _ => Value::Null,
    }
}

#[must_use]
pub fn clear_score_tombstones(records: &[Record], now_ms: u64) -> Vec<Record> {
    records
        .iter()
        .filter(|r| r.id.starts_with("score:") && !r.deleted)
        .map(|r| tombstone(r.id.clone(), now_ms.max(r.updated_at_ms.saturating_add(1))))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::records::live;

    #[test]
    fn adding_a_score_never_edits_retained_old_scores() {
        let original = score_record(
            &HighscoreEntry {
                score: 10,
                date: "2026-01-01T00:00:00.000Z".into(),
            },
            100,
        );
        let deleted = Record {
            id: original.id.clone(),
            updated_at_ms: 101,
            deleted: true,
            payload: String::new(),
        };
        let next = add_score(&[], 20, "2026-01-02T00:00:00.000Z");
        assert_eq!(next.len(), 1);
        let Some(entry) = next.first() else {
            return;
        };
        assert_eq!(entry.score, 20);
        let merged_scores = scores_from_records(&[deleted, score_record(entry, 200)]);
        assert_eq!(
            merged_scores.iter().map(|s| s.score).collect::<Vec<_>>(),
            vec![20]
        );
        assert_eq!(original.updated_at_ms, 100);
    }

    #[test]
    fn deleted_setting_returns_to_default() {
        let records = vec![
            live("setting:musicEnabled", 1, "false"),
            Record {
                id: "setting:musicEnabled".into(),
                updated_at_ms: 2,
                deleted: true,
                payload: String::new(),
            },
        ];
        let settings = apply_settings(
            &records,
            &Settings {
                music_enabled: false,
                ..Settings::default()
            },
        );
        assert!(settings.music_enabled);
    }

    #[test]
    fn remote_setting_overrides_fresh_device_default() {
        let records = vec![live("setting:musicEnabled", 50, "false")];
        let settings = apply_settings(&records, &Settings::default());
        assert!(!settings.music_enabled);
    }

    #[test]
    fn capture_progress_adds_missing_settings_and_scores() {
        let settings = Settings {
            music_enabled: false,
            ..Settings::default()
        };
        let scores = vec![HighscoreEntry {
            score: 1200,
            date: "2024-06-01T12:00:00.000Z".into(),
        }];
        let added = capture_progress(&[], &settings, &scores, 99);
        assert!(
            added
                .iter()
                .any(|r| r.id == "setting:musicEnabled" && r.updated_at_ms == 99)
        );
        assert!(
            added
                .iter()
                .any(|r| r.id == "setting:handedness" && r.updated_at_ms == 0)
        );
        assert!(
            added
                .iter()
                .any(|r| r.id == "score:2024-06-01T12:00:00.000Z:1200")
        );
        assert_eq!(
            capture_progress(&added, &settings, &scores, 200),
            Vec::<Record>::new()
        );
    }
}
