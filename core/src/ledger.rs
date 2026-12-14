//! Diamond ledger: unique `tx:*` records are the source of balance, spends and purchase grants.

use app_kit::sync::Record;
use serde::{Deserialize, Serialize};
use serde_json::json;

use crate::records::{live, value_record};

const MAX_SAFE_INTEGER: i64 = 9_007_199_254_740_991;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TxPayload {
    pub amount: i64,
    pub kind: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub grant: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize, uniffi::Record)]
pub struct LedgerTotals {
    pub balance: i64,
    pub total_earned: i64,
    pub total_spent: i64,
    pub processed_grants: Vec<String>,
}

#[must_use]
pub fn transaction(id: impl Into<String>, amount: i64, kind: &str, grant: Option<&str>) -> Record {
    let payload = TxPayload {
        amount,
        kind: kind.to_owned(),
        grant: grant.map(str::to_owned),
    };
    value_record(id, &json!(payload), 0)
}

/// Sum every live `tx:*` record. Invalid amounts fail the same way JS `ledgerTotals` does.
///
/// # Errors
/// When a payload is not a safe-integer transaction or the running total overflows.
pub fn totals(records: &[Record]) -> Result<LedgerTotals, String> {
    let mut out = LedgerTotals::default();
    for entry in records
        .iter()
        .filter(|entry| entry.id.starts_with("tx:") && !entry.deleted)
    {
        let value: TxPayload =
            serde_json::from_str(&entry.payload).map_err(|_| "Invalid shard transaction")?;
        if !is_safe_integer(value.amount) {
            return Err("Invalid shard transaction".into());
        }
        out.balance = checked_add(out.balance, value.amount)?;
        if value.amount > 0 {
            out.total_earned = checked_add(out.total_earned, value.amount)?;
        } else {
            out.total_spent = checked_add(out.total_spent, -value.amount)?;
        }
        if let Some(grant) = value.grant {
            out.processed_grants.push(grant);
        }
    }
    if ![out.balance, out.total_earned, out.total_spent]
        .into_iter()
        .all(is_safe_integer)
    {
        return Err("Shard balance overflow".into());
    }
    Ok(out)
}

fn is_safe_integer(value: i64) -> bool {
    (-MAX_SAFE_INTEGER..=MAX_SAFE_INTEGER).contains(&value)
}

fn checked_add(a: i64, b: i64) -> Result<i64, String> {
    a.checked_add(b)
        .filter(|&n| is_safe_integer(n))
        .ok_or_else(|| "Shard balance overflow".into())
}

#[must_use]
pub fn purchase_tx(grant_id: &str, shards: i64) -> Record {
    transaction(
        format!("tx:purchase:{grant_id}"),
        shards,
        "purchase",
        Some(grant_id),
    )
}

#[must_use]
pub fn earn_tx(id: impl Into<String>, amount: i64, kind: &str) -> Record {
    transaction(id, amount, kind, None)
}

#[must_use]
pub fn spend_tx(id: impl Into<String>, amount: i64) -> Record {
    transaction(id, -amount, "spend", None)
}

/// Convenience when a payload is a JSON boolean / string already.
#[must_use]
pub fn flag_record(id: impl Into<String>, value: bool, updated_at_ms: u64) -> Record {
    live(id, updated_at_ms, if value { "true" } else { "false" })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::records::live;
    use app_kit::sync::merge;

    #[test]
    fn purchase_dedupes_and_independent_earns_merge() {
        let purchase = purchase_tx("receipt-1", 100);
        let a = vec![
            purchase.clone(),
            earn_tx("tx:earn-a", 10, "score"),
            spend_tx("tx:spend-a", 25),
        ];
        let b = vec![
            purchase,
            earn_tx("tx:earn-b", 15, "score"),
            spend_tx("tx:spend-b", 30),
        ];
        let merged = merge(a, b.clone()).merged;
        let t = totals(&merged);
        assert_eq!(t.as_ref().map(|x| x.balance), Ok(70));
        assert_eq!(
            t.map(|x| x.processed_grants).unwrap_or_default(),
            vec!["receipt-1".to_owned()]
        );
        assert_eq!(totals(&merge(merged, b).merged).map(|x| x.balance), Ok(70));
    }

    #[test]
    fn rejects_fractional_and_overflow() {
        assert!(totals(&[live("tx:x", 0, r#"{"amount":1.5,"kind":"score"}"#)]).is_err());
        let huge = earn_tx("tx:a", MAX_SAFE_INTEGER, "score");
        let one = earn_tx("tx:b", 1, "score");
        assert!(totals(&[huge, one]).is_err());
    }
}
