//! Sync records: kit [`Record`] in memory, wire JSON with `updated_at` (`AsyncStorage` / Firestore).

use app_kit::sync::Record;
use serde_json::{Value, json};

/// Firestore and existing `AsyncStorage` snapshots use `updated_at` in milliseconds.
#[must_use]
pub fn to_wire(record: &Record) -> Value {
    json!({
        "id": record.id,
        "updated_at": record.updated_at_ms,
        "deleted": record.deleted,
        "payload": record.payload,
    })
}

/// Parse one stored sync record. Rejects incomplete or oversized fields the same way JS `readRecord` does.
///
/// # Errors
/// Returns an error when the value is incomplete or field types/sizes are invalid.
pub fn from_wire(value: &Value) -> Result<Record, String> {
    let obj = value.as_object().ok_or("Invalid sync record")?;
    let id = string_field(obj, "id")?;
    let updated_at = number_field(obj, "updated_at")?;
    let deleted = bool_field(obj, "deleted")?;
    let payload = string_field(obj, "payload")?;
    if id.is_empty() || id.len() > 512 || payload.len() > 100_000 {
        return Err("Invalid sync record fields".into());
    }
    Ok(Record {
        id,
        updated_at_ms: updated_at,
        deleted,
        payload,
    })
}

fn string_field(obj: &serde_json::Map<String, Value>, key: &str) -> Result<String, String> {
    obj.get(key)
        .and_then(Value::as_str)
        .map(str::to_owned)
        .ok_or_else(|| "Incomplete sync record".into())
}

fn number_field(obj: &serde_json::Map<String, Value>, key: &str) -> Result<u64, String> {
    let value = obj.get(key).ok_or("Incomplete sync record")?;
    value
        .as_u64()
        .or_else(|| value.as_i64().and_then(|n| u64::try_from(n).ok()))
        .ok_or_else(|| "Invalid sync record fields".into())
}

fn bool_field(obj: &serde_json::Map<String, Value>, key: &str) -> Result<bool, String> {
    obj.get(key)
        .and_then(Value::as_bool)
        .ok_or_else(|| "Incomplete sync record".into())
}

#[must_use]
pub fn live(id: impl Into<String>, updated_at_ms: u64, payload: impl Into<String>) -> Record {
    Record {
        id: id.into(),
        updated_at_ms,
        deleted: false,
        payload: payload.into(),
    }
}

#[must_use]
pub fn tombstone(id: impl Into<String>, updated_at_ms: u64) -> Record {
    Record {
        id: id.into(),
        updated_at_ms,
        deleted: true,
        payload: String::new(),
    }
}

#[must_use]
pub fn value_record(id: impl Into<String>, value: &Value, updated_at_ms: u64) -> Record {
    live(id, updated_at_ms, value.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wire_round_trip_and_rejects_bad_rows() {
        let record = live("score:a", 100, r#"{"score":1,"date":"2026-01-01T00:00:00.000Z"}"#);
        let wire = to_wire(&record);
        assert_eq!(wire.get("updated_at_ms"), None);
        assert_eq!(from_wire(&wire).ok(), Some(record));
        assert!(from_wire(&json!({})).is_err());
        assert!(from_wire(&json!({"id":"","updated_at":1,"deleted":false,"payload":""})).is_err());
        assert!(from_wire(&json!({"id":"x","updated_at":-1,"deleted":false,"payload":""})).is_err());
    }
}
