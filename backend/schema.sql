CREATE TABLE IF NOT EXISTS wallets (
  id TEXT PRIMARY KEY,
  credential_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS purchase_grants (
  id TEXT PRIMARY KEY,
  receipt_key TEXT NOT NULL UNIQUE,
  wallet_id TEXT NOT NULL REFERENCES wallets(id),
  platform TEXT NOT NULL CHECK(platform IN ('ios','android')),
  product_id TEXT NOT NULL,
  transaction_id TEXT NOT NULL,
  shards INTEGER NOT NULL CHECK(shards > 0),
  delivered INTEGER NOT NULL DEFAULT 0 CHECK(delivered IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS purchase_grants_wallet ON purchase_grants(wallet_id);
