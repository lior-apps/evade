const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { setup: commerce } = require('./commerce.cjs');
function load(file, imports, globals = {}) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      exports,
      require: (name) => {
        assert.ok(name in imports, name);
        return imports[name];
      },
      ...globals,
    },
  );
  return exports;
}
function setup(remote = []) {
  const store = commerce();
  const cloud = new Map(remote.map((r) => [encodeURIComponent(r.id), r]));
  const calls = [];
  let offline = false,
    beforeRead = async () => {},
    beforeWrite = () => {};
  const snapshots = () => ({
    docs: [...cloud].map(([id, value]) => ({ ref: { id }, data: () => value })),
  });
  const sdk = firestoreFake({
    cloud,
    calls,
    snapshots,
    read: async () => {
      await beforeRead();
      if (offline) throw new Error('offline');
    },
    write: () => beforeWrite(),
  });
  const timers = new Map();
  let serial = 0;
  const module = load(
    'src/account/sync.ts',
    {
      '@react-native-firebase/firestore': sdk,
      '../state/commerceStore': store,
      '@lior-apps/app-kit': require('@lior-apps/app-kit'),
      './records': load('src/account/records.ts', {}),
      './progress': {
        applyProgress: (records) => store.useCommerceStore.getState().mergeRecords(records),
      },
    },
    {
      setTimeout: (fn) => {
        const id = ++serial;
        timers.set(id, fn);
        return id;
      },
      clearTimeout: (id) => timers.delete(id),
    },
  );
  return {
    ...module,
    store,
    cloud,
    calls,
    offline: (value) => {
      offline = value;
    },
    delayRead: (fn) => {
      beforeRead = fn;
    },
    changeBeforeWrite: (fn) => {
      beforeWrite = fn;
    },
    async pump() {
      const pending = [...timers.values()];
      timers.clear();
      for (const fn of pending) fn();
      for (let i = 0; i < 20; i++) await new Promise(setImmediate);
    },
  };
}
function firestoreFake({ cloud, calls, snapshots, read, write }) {
  return {
    getFirestore: () => ({}),
    collection: (_, ...path) => {
      calls.push(path.join('/'));
      return { path };
    },
    doc: (collection, id) => ({ id, collection }),
    onSnapshot: () => () => calls.push('stop-listener'),
    getDocsFromServer: async () => {
      await read();
      calls.push('read-server');
      return snapshots();
    },
    runTransaction: async (_, work) => {
      write();
      await work({
        get: async (ref) => ({ exists: () => cloud.has(ref.id), data: () => cloud.get(ref.id) }),
        set: (ref, value) => {
          calls.push('write-record');
          cloud.set(ref.id, value);
        },
      });
    },
    writeBatch: () => {
      const ids = [];
      return {
        delete: (ref) => ids.push(ref.id),
        commit: async () => {
          await read();
          for (const id of ids) cloud.delete(id);
          calls.push('delete-batch');
        },
      };
    },
  };
}
module.exports = { setup };
