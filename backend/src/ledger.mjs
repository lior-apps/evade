const check = (condition) => {
  if (!condition) throw new Error('Purchase ownership mismatch');
};
export async function hash(value) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))),
    (b) => b.toString(16).padStart(2, '0'),
  ).join('');
}
export async function createWallet(db) {
  const id = crypto.randomUUID(),
    token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('');
  await db
    .prepare('INSERT INTO wallets(id,credential_hash) VALUES(?,?)')
    .bind(id, await hash(token))
    .run();
  return { id, token };
}
export async function authenticateWallet(db, authorization) {
  check(typeof authorization === 'string' && /^Bearer [0-9a-f]{64}$/.test(authorization));
  const wallet = await db
    .prepare('SELECT id FROM wallets WHERE credential_hash=?')
    .bind(await hash(authorization.slice(7)))
    .first();
  check(wallet);
  return wallet;
}
const view = (row) => ({ id: row.id, shards: row.shards, delivered: !!row.delivered });
export async function findGrant(db, walletId, receiptKey, productId, transactionId) {
  const row = await db
    .prepare('SELECT * FROM purchase_grants WHERE receipt_key=?')
    .bind(receiptKey)
    .first();
  if (!row) return null;
  check(
    row.wallet_id === walletId &&
      row.product_id === productId &&
      row.transaction_id === transactionId,
  );
  return view(row);
}
export async function recordGrant(db, walletId, verified) {
  check(Number.isSafeInteger(verified.shards) && verified.shards > 0);
  await db
    .prepare(
      'INSERT INTO purchase_grants(id,receipt_key,wallet_id,platform,product_id,transaction_id,shards) VALUES(?,?,?,?,?,?,?) ON CONFLICT(receipt_key) DO NOTHING',
    )
    .bind(
      crypto.randomUUID(),
      verified.receiptKey,
      walletId,
      verified.platform,
      verified.productId,
      verified.transactionId,
      verified.shards,
    )
    .run();
  return findGrant(db, walletId, verified.receiptKey, verified.productId, verified.transactionId);
}
export async function acknowledgeGrant(db, walletId, grantId) {
  const row = await db
    .prepare('SELECT * FROM purchase_grants WHERE id=? AND wallet_id=?')
    .bind(grantId, walletId)
    .first();
  check(row);
  await db
    .prepare('UPDATE purchase_grants SET delivered=1 WHERE id=? AND wallet_id=?')
    .bind(grantId, walletId)
    .run();
  return { delivered: true };
}
