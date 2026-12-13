const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, imports = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync(file, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    }).outputText,
    { exports, require: (name) => imports[name], ...globals },
  );
  return exports;
}
const { syncMerge, syncPruneTombstones } = require('@lior-apps/app-kit');
const { readRecord, storedRecord } = load('src/account/records.ts');
const { ledgerTotals, transaction } = load('src/account/ledger.ts');
const plain = (value) => JSON.parse(JSON.stringify(value));
const live = (id, updated_at_ms, payload = '{}') => ({
  id,
  updated_at_ms,
  deleted: false,
  payload,
});
const tomb = (id, updated_at_ms) => ({ ...live(id, updated_at_ms, ''), deleted: true });
test('app-kit: newer wins and goes only to the side missing it', () => {
  const old = live('shift-1', 100, '{"tips":10}'),
    next = live('shift-1', 200, '{"tips":25}');
  assert.deepEqual(plain(syncMerge([next], [old])), {
    merged: [next],
    to_upload: [next],
    to_apply_locally: [],
  });
  assert.deepEqual(plain(syncMerge([old], [next])), {
    merged: [next],
    to_upload: [],
    to_apply_locally: [next],
  });
});
test('app-kit: tombstone beats older edit and loses to newer edit', () => {
  const deleted = tomb('shift-1', 200),
    newer = live('shift-1', 201);
  assert.deepEqual(plain(syncMerge([live('shift-1', 199)], [deleted]).merged), [deleted]);
  assert.deepEqual(plain(syncMerge([newer], [deleted]).merged), [newer]);
});
test('app-kit: same millisecond tombstone, then larger payload wins', () => {
  const small = live('a', 100, '{"n":1}'),
    large = live('a', 100, '{"z":1}');
  assert.deepEqual(plain(syncMerge([small], [large]).merged), [large]);
  for (const pair of [
    [[large], [tomb('a', 100)]],
    [[tomb('a', 100)], [large]],
  ])
    assert.deepEqual(plain(syncMerge(...pair).merged), [tomb('a', 100)]);
  // UTF-8 ordering differs from JavaScript UTF-16 ordering for these characters.
  assert.equal(syncMerge([live('a', 1, '\uE000')], [live('a', 1, '😀')]).merged[0].payload, '😀');
});
test('app-kit: identical, empty, disjoint and repeated ids', () => {
  const same = [live('a', 100), tomb('b', 50)];
  assert.deepEqual(plain(syncMerge(same, same)), {
    merged: same,
    to_upload: [],
    to_apply_locally: [],
  });
  assert.deepEqual(plain(syncMerge([], [])), { merged: [], to_upload: [], to_apply_locally: [] });
  assert.deepEqual(plain(syncMerge(same, []).to_upload), same);
  assert.deepEqual(plain(syncMerge([], same).to_apply_locally), same);
  const device = [live('d2', 10), live('d1', 20)],
    account = [live('c1', 5), tomb('c2', 30)];
  assert.deepEqual(plain(syncMerge(device, account).merged.map((r) => r.id)), [
    'c1',
    'c2',
    'd1',
    'd2',
  ]);
  assert.deepEqual(
    plain(syncMerge([live('a', 1, 'old'), live('a', 3, 'new'), live('a', 2, 'mid')], []).merged),
    [live('a', 3, 'new')],
  );
});
test('app-kit: tombstone retention boundaries, zero window and fast clock', () => {
  const rows = [
    tomb('edge', 9000),
    tomb('old', 8999),
    tomb('fresh', 9999),
    tomb('fast', 10500),
    live('alive', 0),
    tomb('ancient', 0),
  ];
  assert.deepEqual(plain(syncPruneTombstones(rows, 10000, 1000).map((r) => r.id)), [
    'edge',
    'fresh',
    'fast',
    'alive',
  ]);
  assert.deepEqual(
    plain(
      syncPruneTombstones([tomb('now', 500), tomb('before', 499), live('alive', 1)], 500, 0).map(
        (r) => r.id,
      ),
    ),
    ['now', 'alive'],
  );
});
test('app-kit properties: commutative, idempotent, lossless and associative across 500 seeded sets', () => {
  let seed = 19;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed;
  };
  const rows = () =>
    Array.from({ length: random() % 12 }, () => ({
      id: String(random() % 5),
      updated_at_ms: random() % 4,
      deleted: random() % 2 === 0,
      payload: String(random() % 3),
    }));
  const apply = (before, changes) => syncMerge(before, changes).merged;
  for (let i = 0; i < 500; i++) {
    const a = rows(),
      b = rows(),
      c = rows(),
      result = syncMerge(a, b);
    assert.deepEqual(plain(result.merged), plain(syncMerge(b, a).merged));
    assert.deepEqual(plain(syncMerge(result.merged, result.merged).to_upload), []);
    assert.deepEqual(plain(apply(a, result.to_apply_locally)), plain(result.merged));
    assert.deepEqual(plain(apply(b, result.to_upload)), plain(result.merged));
    assert.deepEqual(
      plain(syncMerge(result.merged, c).merged),
      plain(syncMerge(a, syncMerge(b, c).merged).merged),
    );
    assert.equal(new Set([...a, ...b].map((r) => r.id)).size, result.merged.length);
    for (const r of [...a, ...b]) assert.equal(syncMerge([r], result.merged).to_upload.length, 0);
  }
});
test('sync boundary rejects invalid records and invalid money', () => {
  for (const value of [
    null,
    {},
    storedRecord(live('', 1)),
    storedRecord(live('x', -1)),
    { ...storedRecord(live('x', 1)), payload: 0 },
  ])
    assert.throws(() => readRecord(value));
  assert.throws(() => ledgerTotals([live('tx:x', 0, '{"amount":1.5}')]));
  assert.throws(() =>
    ledgerTotals([
      transaction('tx:a', Number.MAX_SAFE_INTEGER, 'earn'),
      transaction('tx:b', 1, 'earn'),
    ]),
  );
});
test('shards are unique transactions minus spends across devices and retries', () => {
  const purchase = transaction('tx:purchase:receipt-1', 100, 'purchase', 'receipt-1');
  const a = [
    purchase,
    transaction('tx:earn-a', 10, 'score'),
    transaction('tx:spend-a', -25, 'spend'),
  ];
  const b = [
    purchase,
    transaction('tx:earn-b', 15, 'score'),
    transaction('tx:spend-b', -30, 'spend'),
  ];
  const result = syncMerge(a, b);
  assert.equal(ledgerTotals(result.merged).balance, 70);
  assert.deepEqual(plain(ledgerTotals(result.merged).processedGrants), ['receipt-1']);
  assert.equal(ledgerTotals(syncMerge(result.merged, b).merged).balance, 70);
});

test('keyboard and controller directions preserve diagonal speed and opposing keys cancel', () => {
  const { inputDirection } = load('src/game/input.ts');
  assert.deepEqual(plain(inputDirection(new Set(['ArrowLeft', 'ArrowRight']), { x: 0, y: 0 })), {
    x: 0,
    y: 0,
  });
  const diagonal = inputDirection(new Set(['w', 'd']), { x: 0, y: 0 });
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 0.00001);
  assert.equal(inputDirection(new Set(), { x: -0.5, y: 0 }).x, -0.5);
  assert.deepEqual(plain(inputDirection(new Set(), { x: 0.08, y: -0.1 })), { x: 0, y: 0 });
  assert.equal(inputDirection(new Set(['\uF703']), { x: 0, y: 0 }).x, 1);
});

test('Expo Go keeps touch gameplay without looking up the custom native input view', () => {
  const module = load('src/game/HardwareInput.tsx', {
    react: {},
    'react/jsx-runtime': {},
    'react-native': {
      Platform: { OS: 'ios' },
      requireNativeComponent() {
        throw new Error('Unavailable in Expo Go');
      },
    },
    '../utils/environment': { isExpoGo: true },
    './input': {},
  });
  assert.equal(typeof module.HardwareInput, 'function');
});

test('pointer hover bootstrap enables native flags and leaves web input alone', () => {
  for (const platform of ['ios', 'android', 'web']) {
    const flags = {
      shouldEmitW3CPointerEvents: () => false,
      shouldPressibilityUseW3CPointerEventsForHover: () => false,
    };
    load('src/config/pointerEvents.ts', {
      'react-native': { Platform: { OS: platform } },
      'react-native/Libraries/ReactNative/ReactNativeFeatureFlags': { default: flags },
    });
    assert.equal(flags.shouldEmitW3CPointerEvents(), platform !== 'web');
    assert.equal(flags.shouldPressibilityUseW3CPointerEventsForHover(), platform !== 'web');
  }
});

test('disconnecting hardware clears held keys so movement stops', () => {
  const effects = [];
  let tick;
  const x = { value: 100 },
    y = { value: 100 };
  const module = load(
    'src/game/HardwareInput.tsx',
    {
      react: { useRef: (current) => ({ current }), useEffect: (fn) => effects.push(fn) },
      'react/jsx-runtime': { jsx: (type, props) => ({ type, props }) },
      'react-native': {
        Platform: { OS: 'android' },
        requireNativeComponent: () => 'Surface',
        StyleSheet: { absoluteFill: {} },
        AppState: { addEventListener: () => ({ remove() {} }) },
      },
      '../utils/environment': { isExpoGo: false },
      './input': load('src/game/input.ts'),
    },
    {
      setInterval: (fn) => {
        tick = fn;
        return 1;
      },
      clearInterval() {},
    },
  );
  const view = module.HardwareInput({
    engine: {
      current: {
        getState: () => ({
          isPaused: false,
          isGameOver: false,
          screenWidth: 360,
          screenHeight: 640,
        }),
        setPlayerPosition() {},
      },
    },
    x,
    y,
    enabled: true,
    start() {},
    finish() {},
  });
  const cleanup = effects[0]();
  view.props.onInput({ nativeEvent: { key: 'ArrowRight', down: true } });
  tick();
  assert.equal(x.value, 105);
  view.props.onInput({ nativeEvent: { reset: true } });
  tick();
  assert.equal(x.value, 105);
  cleanup();
});
