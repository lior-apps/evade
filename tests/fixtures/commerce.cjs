const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
function setup(initial = new Map()) {
  const saved = new Map(initial);
  let fail = false,
    active = 0,
    maxActive = 0;
  const storage = {
    getItem: async (key) => saved.get(key) ?? null,
    setItem: async (key, value) => {
      active++;
      maxActive = Math.max(maxActive, active);
      await new Promise(setImmediate);
      active--;
      if (fail) {
        fail = false;
        throw new Error('disk full');
      }
      saved.set(key, value);
    },
    removeItem: async (key) => saved.delete(key),
  };
  const cache = new Map();
  function load(file) {
    file = path.resolve(file);
    if (cache.has(file)) return cache.get(file);
    const exports = {};
    cache.set(file, exports);
    vm.runInNewContext(
      ts.transpileModule(readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2015 },
      }).outputText,
      {
        exports,
        __DEV__: false,
        console,
        Promise,
        require(name) {
          if (name === '@react-native-async-storage/async-storage') return { default: storage };
          if (name === '../analytics') return { trackShardsChanged() {} };
          if (name.endsWith('.mp3')) return 1;
          if (name.startsWith('.')) return load(path.resolve(path.dirname(file), `${name}.ts`));
          return require(name);
        },
      },
    );
    return exports;
  }
  const module = load('src/state/commerceStore.ts');
  return {
    ...module,
    load,
    saved,
    fail: () => {
      fail = true;
    },
    maxActive: () => maxActive,
  };
}

module.exports = { setup };
