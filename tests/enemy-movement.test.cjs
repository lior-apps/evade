const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function load(path, imports = {}) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync(path, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    { exports, require: (name) => imports[name] },
  );
  return exports;
}
const constants = load('src/game/constants.ts');
const { updateEnemies } = load('src/game/systems/movement.ts', { '../constants': constants });

test('enemies lock their heading, survive mid-screen, and score removal only beyond their radius', () => {
  const enemy = {
    id: 'enemy',
    position: { x: 100, y: 100 },
    jitterAngle: 0,
    lastJitterUpdate: 0,
    spawnTime: 0,
    speedTier: 'slow',
    speed: 100,
    heading: 0,
  };
  const step = (enemies, target, time, delta = 100) =>
    updateEnemies(enemies, target, delta, time, {
      jitterIntensity: 0,
      screenWidth: 1000,
      screenHeight: 1000,
    });
  const tracking = step([enemy], { x: 100, y: 500 }, 500);
  assert.equal(tracking.enemies[0].position.y, 110);
  const locked = step(tracking.enemies, { x: 500, y: 100 }, 1100);
  assert.equal(locked.enemies[0].position.x, 100);
  assert.equal(locked.enemies[0].position.y, 120);
  const alive = step(locked.enemies, { x: 0, y: 0 }, 4500);
  assert.equal(alive.removedCount, 0);
  const edge = { ...enemy, position: { x: 1000 + constants.GAME.ENEMY_RADIUS, y: 100 } };
  assert.equal(step([edge], { x: 0, y: 0 }, 4500, 0).removedCount, 0);
  assert.equal(step([edge], { x: 0, y: 0 }, 4500).removedCount, 1);
  assert.equal(step([enemy], { x: 0, y: 0 }, constants.GAME.ENEMY_MAX_TTL + 1, 0).removedCount, 1);
});

test('engine uses debug flags, starts spawning after touch, and awards points on exit', () => {
  const flags = { startAtSeconds: 30, godMode: true, enemySpeedMultiplier: 2 };
  const { engine, spawn } = makeEngine(flags);
  engine.start();
  engine.resume();
  assert.equal(engine.getState().playTime, 30000);
  engine.update(5200, 200);
  assert.equal(engine.getState().enemies.length, 0);
  engine.update(5300, 100);
  assert.equal(engine.getState().enemies.length, 1);
  const state = engine.getState();
  state.enemies = [
    {
      ...state.enemies[0],
      position: { ...state.playerPosition },
      spawnTime: 0,
      heading: 0,
      speed: 100,
    },
  ];
  engine.update(5400, 100);
  assert.equal(state.isGameOver, false);
  assert.equal(state.enemies[0].position.x, state.playerPosition.x + 20);
  state.enemies[0].position.x = 1000 + constants.GAME.ENEMY_RADIUS;
  engine.update(5500, 100);
  assert.equal(state.enemies.length, 0);
  assert.ok(state.score > 0);
  assertResizePreservesRun(engine);
  flags.godMode = false;
  engine.getState().enemies = [
    spawn.createEnemy({ ...engine.getState().playerPosition }, 5500, engine.getState().playTime),
  ];
  engine.update(5600, 100);
  assert.equal(engine.getState().isGameOver, true);
});

function assertResizePreservesRun(engine) {
  const beforeResize = engine.getState();
  const score = beforeResize.score;
  const playTime = beforeResize.playTime;
  const position = { ...beforeResize.playerPosition };
  engine.resize(720, 960);
  assert.equal(engine.getState().score, score);
  assert.equal(engine.getState().playTime, playTime);
  assert.equal(engine.getState().hasStarted, true);
  assert.equal(engine.getState().playerPosition.x, position.x * 0.72);
  assert.equal(engine.getState().playerPosition.y, position.y * 0.96);
  engine.resize(1000, 1000);
}

function makeEngine(flags) {
  const imports = { '../constants': constants };
  const difficulty = load('src/game/systems/difficulty.ts', imports);
  const spawn = load('src/game/systems/spawn.ts', imports);
  const movement = load('src/game/systems/movement.ts', imports);
  const collision = load('src/game/systems/collision.ts', imports);
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/game/GameEngine.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    {
      exports,
      performance: { now: () => 5000 },
      requestAnimationFrame: () => 1,
      require: (name) =>
        ({
          '../state/featureFlagStore': { getFlags: () => flags },
          './constants': constants,
          './systems/difficulty': difficulty,
          './systems/spawn': spawn,
          './systems/movement': movement,
          './systems/collision': collision,
        })[name],
    },
  );
  return { engine: new exports.GameEngine(1000, 1000, 'right'), spawn };
}

test('fatal collision preserves the actual shape, variant and remaining color lifetime', () => {
  const { engine, spawn } = makeEngine({ startAtSeconds: 0, enemySpeedMultiplier: 1 });
  engine.start();
  engine.resume();
  const state = engine.getState();
  let result;
  engine.setEventCallback((event, data) => {
    if (event === 'gameOver') result = data;
  });
  state.enemies = [
    {
      ...spawn.createEnemy({ ...state.playerPosition }, 5000, 0),
      shape: 'star',
      speedTier: 'fast',
      colorVariant: 2,
    },
  ];
  engine.update(5200, 200);
  assert.equal(result.enemy.shape, 'star');
  assert.equal(result.enemy.speedTier, 'fast');
  assert.equal(result.enemy.colorVariant, 2);
  assert.equal(result.enemy.ttlPercent, 1 - 200 / constants.GAME.ENEMY_MAX_TTL);
});
