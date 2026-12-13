const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
const tick = () => new Promise(setImmediate);
const compile = (path) =>
  ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;

function setup({ holdMusic = false, failMusic = false, blockPlay = false } = {}) {
  const state = { holdMusic, failMusic, blockPlay };
  state.sounds = [];
  state.events = [];
  state.release = undefined;
  state.maxPlaying = 0;
  state.gate = new Promise((resolve) => {
    state.release = resolve;
  });
  state.registry = { DEFAULT_SOUNDTRACK: 'level-1', getSoundtrack: (id) => ({ id, source: id }) };
  state.audio = createAudioSDK(state);
  state.exports = {};
  vm.runInNewContext(compile('src/audio/audioManager.ts'), {
    exports: state.exports,
    require: (name) =>
      (() => {
        if (name === '../utils/diagnostics') return { warn() {} };
        if (name === 'expo-av') {
          return { Audio: state.audio };
        }
        if (name === '../config/flags') return { isUITest: () => false };
        if (name === './soundtracks') {
          return state.registry;
        }
        return name;
      })(),
    console: { warn() {} },
  });
  return {
    manager: state.exports.audioManager,
    sounds: state.sounds,
    events: state.events,
    release: state.release,
    playing: () => state.sounds.filter((s) => s.music && s.playing),
    maxPlaying: () => state.maxPlaying,
  };
}

test('initial configuration waits for loading and repeated sync does not restart music', async () => {
  const s = setup();
  await s.manager.setMusic('level-1', true);
  assert.equal(s.playing().length, 1);
  s.playing()[0].position = 37;
  await s.manager.setMusic('level-1', true);
  assert.equal(s.playing()[0].position, 37);
  assert.equal(s.events.filter((e) => e === 'play:level-1').length, 1);
});

test('switch unloads the previous soundtrack before the new one plays', async () => {
  const s = setup();
  await s.manager.setMusic('level-1', true);
  await s.manager.setMusic('level-2', true);
  assert.equal(s.playing()[0].source, 'level-2');
  assert.equal(s.maxPlaying(), 1);
  assert.ok(s.events.indexOf('unload:level-1') < s.events.indexOf('play:level-2'));
});

test('rapid selections discard a stale in-flight load and only play the latest', async () => {
  const s = setup({ holdMusic: true });
  const first = s.manager.setMusic('level-1', true);
  await tick();
  const second = s.manager.setMusic('level-2', true);
  const third = s.manager.setMusic('level-3', true);
  s.release();
  await Promise.all([first, second, third]);
  assert.deepEqual(
    s.playing().map((s) => s.source),
    ['level-3'],
  );
  assert.equal(s.maxPlaying(), 1);
  assert.equal(s.sounds.find((s) => s.source === 'level-1').unloaded, true);
  assert.equal(s.events.includes('play:level-1'), false);
});

test('muting or backgrounding during load prevents later autoplay', async () => {
  for (const action of ['mute', 'background']) {
    const s = setup({ holdMusic: true });
    const initial = s.manager.setMusic('level-1', true);
    await tick();
    const change =
      action === 'mute' ? s.manager.setMusic('level-1', false) : s.manager.setAppActive(false);
    s.release();
    await Promise.all([initial, change]);
    assert.equal(s.playing().length, 0);
    assert.equal(
      s.events.some((e) => e.startsWith('play:')),
      false,
    );
  }
});

test('mute keeps selected music silent and foreground resumes its position only when enabled', async () => {
  const s = setup();
  await s.manager.setMusic('level-1', true);
  s.playing()[0].position = 37;
  await s.manager.setAppActive(false);
  assert.equal(s.playing().length, 0);
  await s.manager.setAppActive(true);
  assert.equal(s.playing()[0].position, 37);
  await s.manager.setMusic('level-2', false);
  await s.manager.setAppActive(false);
  await s.manager.setAppActive(true);
  assert.equal(s.playing().length, 0);
  assert.equal(s.events.includes('play:level-2'), false);
  await s.manager.setMusic('level-2', true);
  assert.equal(s.playing()[0].source, 'level-2');
});

test('unload during a pending load prevents orphaned playback and permits a clean reload', async () => {
  const s = setup({ holdMusic: true });
  const initial = s.manager.setMusic('level-1', true);
  await tick();
  const unloading = s.manager.unload();
  s.release();
  await Promise.all([initial, unloading]);
  assert.equal(s.playing().length, 0);
  assert.ok(s.sounds.every((s) => s.unloaded));
  await s.manager.setMusic('level-2', true);
  assert.equal(s.playing()[0].source, 'level-2');
});

test('failed soundtrack load remains silent and can be retried', async () => {
  const s = setup({ failMusic: true });
  await s.manager.setMusic('level-1', true);
  assert.equal(s.playing().length, 0);
  await s.manager.playMusic();
  assert.equal(s.playing()[0].source, 'level-1');
});

test('a rejected autoplay attempt can resume the same loaded track after a user gesture', async () => {
  const s = setup({ blockPlay: true });
  await s.manager.setMusic('level-1', true);
  assert.equal(s.playing().length, 0);
  await s.manager.playMusic();
  assert.equal(s.playing()[0].source, 'level-1');
  assert.equal(s.sounds.filter((s) => s.music).length, 1);
});

test('soundtrack selection persists, preserves mute and reset restores the default', async () => {
  const memory = new Map();
  const storage = {
    getItem: async (key) => memory.get(key) ?? null,
    setItem: async (key, value) => {
      memory.set(key, value);
    },
    removeItem: async (key) => {
      memory.delete(key);
    },
  };
  function load() {
    const exports = {};
    vm.runInNewContext(compile('src/state/settingsStore.ts'), {
      exports,
      require: (name) =>
        (() => {
          if (name === '@react-native-async-storage/async-storage') {
            return { default: storage };
          }
          if (name === '../audio/soundtracks') {
            return { DEFAULT_SOUNDTRACK: 'level-1' };
          }
          return require(name);
        })(),
      console,
    });
    return exports.useSettingsStore;
  }
  const store = load();
  await store.persist.rehydrate();
  store.getState().setMusicEnabled(false);
  store.getState().setSoundtrack('level-3');
  await tick();
  const restored = load();
  await restored.persist.rehydrate();
  assert.equal(restored.getState().soundtrack, 'level-3');
  assert.equal(restored.getState().musicEnabled, false);
  restored.getState().reset();
  assert.equal(restored.getState().soundtrack, 'level-1');
});

function createAudioSDK(state) {
  return {
    setAudioModeAsync: async () => {},
    Sound: {
      createAsync: createSoundLoader(state),
    },
  };
}

function createSoundLoader(state) {
  return async (source) => {
    const music = !String(source).includes('gameover') && !String(source).includes('explosion');
    if (music && state.failMusic) {
      state.failMusic = false;
      throw new Error('Asset unavailable');
    }
    const sound = {
      source,
      music,
      playing: false,
      unloaded: false,
      position: 0,
      async getStatusAsync() {
        return { isLoaded: !this.unloaded, isPlaying: this.playing };
      },
      async setPositionAsync(value) {
        this.position = value;
      },
      async playAsync() {
        if (this.music && state.blockPlay) {
          state.blockPlay = false;
          throw new Error('NotAllowedError');
        }
        this.playing = true;
        state.events.push(`play:${source}`);
        state.maxPlaying = Math.max(
          state.maxPlaying,
          state.sounds.filter((s) => s.music && s.playing).length,
        );
      },
      async pauseAsync() {
        this.playing = false;
        state.events.push(`pause:${source}`);
      },
      async stopAsync() {
        this.playing = false;
        this.position = 0;
        state.events.push(`stop:${source}`);
      },
      async unloadAsync() {
        this.playing = false;
        this.unloaded = true;
        state.events.push(`unload:${source}`);
      },
    };
    state.sounds.push(sound);
    if (music && state.holdMusic) {
      state.holdMusic = false;
      await state.gate;
    }
    return { sound };
  };
}
