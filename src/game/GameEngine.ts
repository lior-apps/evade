import { getFlags } from '../state/featureFlagStore';
import { GAME } from './constants';
import { checkCollision } from './systems/collision';
import { getDifficultyParams, getSpawnZone } from './systems/difficulty';
import { updateEnemies } from './systems/movement';
import {
  createBooster,
  createDebuff,
  createEnemy,
  getBoosterSpawnPosition,
  getDebuffSpawnPosition,
  getSpawnPosition,
  isBoosterExpired,
  isDebuffExpired,
  shouldSpawn,
  shouldSpawnBooster,
  shouldSpawnDebuff,
} from './systems/spawn';
import type { Booster, Debuff, Enemy, GameState, Handedness, Position } from './types';

export interface GameOverData {
  score: number;
  collisionPosition?: Position;
  enemy?: Pick<Enemy, 'shape' | 'speedTier' | 'colorVariant'> & { ttlPercent: number };
}

type GameEvent =
  | [event: 'gameOver', data: GameOverData]
  | [event: 'scoreUpdate', data: number]
  | [event: 'stateChange', data?: undefined]
  | [event: 'boosterCollected', data: Booster['type']]
  | [event: 'debuffCollected', data: Debuff['type']]
  | [event: 'closeDodge', data: Enemy['speedTier']];
export type GameEventCallback = (...event: GameEvent) => void;

export class GameEngine {
  private state: GameState;
  private runStats = {
    enemies_dodged: 0,
    close_dodges: 0,
    boosters_collected: 0,
    debuffs_collected: 0,
  };
  private nearEnemies = new Set<string>();
  private dodgedEnemies = new Set<string>();

  getRunStats() {
    return { ...this.runStats };
  }

  private handedness: Handedness;
  private animationFrameId: number | null = null;
  private lastTimestamp: number = 0;
  private eventCallback: GameEventCallback | null = null;

  constructor(screenWidth: number, screenHeight: number, handedness: Handedness) {
    this.handedness = handedness;
    this.state = this.createInitialState(screenWidth, screenHeight);
  }

  private createInitialState(screenWidth: number, screenHeight: number): GameState {
    return {
      isRunning: false,
      isPaused: true,
      isGameOver: false,
      hasStarted: false,
      score: 0,
      playTime: getFlags().startAtSeconds * 1000,
      playerPosition: { x: screenWidth / 2, y: screenHeight / 2 },
      enemies: [],
      boosters: [],
      debuffs: [],
      activeEffects: {
        shield: { active: false, endTime: 0 },
        multiplier: { active: false, endTime: 0, value: 1 },
        enlarge: { active: false, endTime: 0, scale: 1 },
      },
      startTime: 0,
      lastSpawnTime: 0,
      lastBoosterSpawnTime: 0,
      lastDebuffSpawnTime: 0,
      screenWidth,
      screenHeight,
    };
  }

  setEventCallback(callback: GameEventCallback): void {
    this.eventCallback = callback;
  }

  private emit(...event: GameEvent): void {
    this.eventCallback?.(...event);
  }

  getState(): GameState {
    return this.state;
  }

  resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    const sx = width / this.state.screenWidth,
      sy = height / this.state.screenHeight;
    const scale = (position: Position) => ({ x: position.x * sx, y: position.y * sy });
    this.state = {
      ...this.state,
      screenWidth: width,
      screenHeight: height,
      playerPosition: scale(this.state.playerPosition),
      enemies: this.state.enemies.map((item) => ({ ...item, position: scale(item.position) })),
      boosters: this.state.boosters.map((item) => ({ ...item, position: scale(item.position) })),
      debuffs: this.state.debuffs.map((item) => ({ ...item, position: scale(item.position) })),
    };
  }
  setPlayerPosition(x: number, y: number): void {
    this.state.playerPosition = { x, y };
  }

  setHandedness(handedness: Handedness): void {
    this.handedness = handedness;
  }

  start(): void {
    if (this.state.isRunning) return;

    this.runStats = {
      enemies_dodged: 0,
      close_dodges: 0,
      boosters_collected: 0,
      debuffs_collected: 0,
    };
    this.nearEnemies.clear();
    this.dodgedEnemies.clear();
    const now = performance.now();
    this.state = {
      ...this.createInitialState(this.state.screenWidth, this.state.screenHeight),
      isRunning: true,
      isPaused: true, // Wait for first touch
      hasStarted: false,
      startTime: now,
      lastSpawnTime: now,
      lastBoosterSpawnTime: now,
      lastDebuffSpawnTime: now,
    };
    this.lastTimestamp = now;
    this.emit('stateChange');
    this.loop(now);
  }

  resume(): void {
    if (!this.state.isRunning || !this.state.isPaused) return;
    const now = performance.now();
    if (!this.state.hasStarted) {
      this.state.lastSpawnTime =
        now - getDifficultyParams(this.state.playTime).spawnInterval + GAME.FIRST_ENEMY_DELAY;
    }
    this.state.isPaused = false;
    this.state.hasStarted = true;
    this.lastTimestamp = now;
    this.emit('stateChange');
  }

  pause(): void {
    if (!this.state.isRunning || this.state.isPaused) return;
    this.state.isPaused = true;
    this.emit('stateChange');
  }

  stop(): void {
    this.state.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.emit('stateChange');
  }

  triggerGameOver(): void {
    if (!this.state.isRunning || this.state.isGameOver) return;
    this.state.isGameOver = true;
    this.state.isRunning = false;
    const gameOverData: GameOverData = { score: this.state.score };
    this.emit('gameOver', gameOverData);
  }

  continueGame(shieldDuration: number): void {
    if (!this.state.isGameOver) return;

    // Reset game over state
    this.state.isGameOver = false;
    this.state.isRunning = true;
    this.state.isPaused = true; // Wait for touch to resume

    // Activate shield
    const now = performance.now();
    this.state.activeEffects.shield.active = true;
    this.state.activeEffects.shield.endTime = now + shieldDuration;

    // Clear nearby enemies for safety
    this.state.enemies = this.state.enemies.filter(
      (enemy) =>
        Math.hypot(
          enemy.position.x - this.state.playerPosition.x,
          enemy.position.y - this.state.playerPosition.y,
        ) >
        GAME.PLAYER_RADIUS + GAME.ENEMY_RADIUS + 100,
    );

    this.lastTimestamp = now;
    this.emit('stateChange');
    this.loop(now);
  }

  private loop = (timestamp: number): void => {
    if (!this.state.isRunning) return;

    if (!this.state.isPaused && !this.state.isGameOver) {
      const deltaTime = timestamp - this.lastTimestamp;
      this.update(timestamp, deltaTime);
    }

    this.lastTimestamp = timestamp;
    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  private update(timestamp: number, deltaTime: number): void {
    this.state.playTime += deltaTime;
    const difficulty = getDifficultyParams(this.state.playTime);
    this.updateActiveEffects(timestamp);
    const playerRadius = this.state.activeEffects.enlarge.active
      ? GAME.PLAYER_RADIUS * this.state.activeEffects.enlarge.scale
      : GAME.PLAYER_RADIUS;
    if (this.resolveCollision(playerRadius, timestamp)) return;
    this.trackCloseDodges(playerRadius);
    this.collectItems(timestamp);
    this.spawnEnemies(timestamp, difficulty);
    this.spawnBoosters(timestamp);
    this.spawnDebuffs(timestamp);
    this.moveEnemies(timestamp, deltaTime, difficulty);
  }

  private resolveCollision(playerRadius: number, timestamp: number): boolean {
    const collidedEnemy = checkCollision(
      this.state.playerPosition,
      this.state.enemies,
      playerRadius,
    );
    if (collidedEnemy && !getFlags().godMode) {
      if (this.state.activeEffects.shield.active) {
        // Shield absorbs hit - clear all nearby enemies
        this.state.enemies = this.state.enemies.filter(
          (enemy) =>
            Math.hypot(
              enemy.position.x - this.state.playerPosition.x,
              enemy.position.y - this.state.playerPosition.y,
            ) >
            GAME.PLAYER_RADIUS + GAME.ENEMY_RADIUS + 50,
        );
        // Deactivate shield after use
        this.state.activeEffects.shield.active = false;
        this.state.activeEffects.shield.endTime = 0;
      } else {
        this.state.isGameOver = true;
        this.state.isRunning = false;
        const gameOverData: GameOverData = {
          score: this.state.score,
          collisionPosition: collidedEnemy.position,
          enemy: {
            speedTier: collidedEnemy.speedTier,
            shape: collidedEnemy.shape,
            colorVariant: collidedEnemy.colorVariant,
            ttlPercent: Math.max(0, 1 - (timestamp - collidedEnemy.spawnTime) / GAME.ENEMY_MAX_TTL),
          },
        };
        this.emit('gameOver', gameOverData);
        return true;
      }
    }
    return false;
  }

  private trackCloseDodges(playerRadius: number): void {
    // Count a close dodge once, after an enemy leaves the near-collision band alive.
    const collisionRadius = playerRadius + GAME.ENEMY_RADIUS;
    for (const enemy of this.state.enemies) {
      const distance = Math.hypot(
        enemy.position.x - this.state.playerPosition.x,
        enemy.position.y - this.state.playerPosition.y,
      );
      if (distance >= collisionRadius && distance < collisionRadius + 20)
        this.nearEnemies.add(enemy.id);
      else if (
        distance >= collisionRadius + 20 &&
        this.nearEnemies.has(enemy.id) &&
        !this.dodgedEnemies.has(enemy.id)
      ) {
        this.dodgedEnemies.add(enemy.id);
        this.runStats.close_dodges++;
        this.emit('closeDodge', enemy.speedTier);
      }
    }
  }

  private collectItems(timestamp: number): void {
    // 2. Check booster collection
    const collectedBooster = this.checkBoosterCollection();
    if (collectedBooster) {
      this.applyBoosterEffect(collectedBooster, timestamp);
      this.state.boosters = this.state.boosters.filter((b) => b.id !== collectedBooster.id);
      this.runStats.boosters_collected++;
      this.emit('boosterCollected', collectedBooster.type);
    }

    // 2b. Check debuff collection
    const collectedDebuff = this.checkDebuffCollection();
    if (collectedDebuff) {
      this.applyDebuffEffect(collectedDebuff, timestamp);
      this.state.debuffs = this.state.debuffs.filter((d) => d.id !== collectedDebuff.id);
      this.runStats.debuffs_collected++;
      this.emit('debuffCollected', collectedDebuff.type);
    }
  }

  private spawnEnemies(
    timestamp: number,
    difficulty: ReturnType<typeof getDifficultyParams>,
  ): void {
    // 3. Spawn enemies
    if (
      shouldSpawn(
        this.state.lastSpawnTime,
        timestamp,
        difficulty.spawnInterval,
        this.state.enemies.length,
        difficulty.maxEnemies,
      )
    ) {
      const spawnZone = getSpawnZone(this.state.playTime);
      const position = getSpawnPosition(
        spawnZone,
        this.state.screenWidth,
        this.state.screenHeight,
        this.handedness,
      );
      const enemy = createEnemy(position, timestamp, this.state.playTime);
      this.state.enemies.push(enemy);
      this.state.lastSpawnTime = timestamp;
    }
  }

  private spawnBoosters(timestamp: number): void {
    // 4. Spawn boosters
    if (
      shouldSpawnBooster(this.state.lastBoosterSpawnTime, timestamp, this.state.boosters.length)
    ) {
      const position = getBoosterSpawnPosition(
        this.state.screenWidth,
        this.state.screenHeight,
        this.state.playerPosition,
      );
      const booster = createBooster(position, timestamp);
      this.state.boosters.push(booster);
      this.state.lastBoosterSpawnTime = timestamp;
    }
  }

  private spawnDebuffs(timestamp: number): void {
    // 4b. Spawn debuffs
    if (
      shouldSpawnDebuff(
        this.state.playTime,
        this.state.lastDebuffSpawnTime,
        timestamp,
        this.state.debuffs.length,
      )
    ) {
      const boosterPositions = this.state.boosters.map((b) => b.position);
      const position = getDebuffSpawnPosition(
        this.state.screenWidth,
        this.state.screenHeight,
        this.state.playerPosition,
        boosterPositions,
      );
      const debuff = createDebuff(position, timestamp);
      this.state.debuffs.push(debuff);
      this.state.lastDebuffSpawnTime = timestamp;
    }
  }

  private moveEnemies(
    timestamp: number,
    deltaTime: number,
    difficulty: ReturnType<typeof getDifficultyParams>,
  ): void {
    // 5. Remove expired boosters
    this.state.boosters = this.state.boosters.filter(
      (booster) => !isBoosterExpired(booster, timestamp),
    );

    // 5b. Remove expired debuffs
    this.state.debuffs = this.state.debuffs.filter((debuff) => !isDebuffExpired(debuff, timestamp));

    // 6. Move enemies and track removed (each enemy uses its own speed)
    const result = updateEnemies(
      this.state.enemies,
      this.state.playerPosition,
      deltaTime,
      timestamp,
      {
        jitterIntensity: difficulty.jitterIntensity,
        screenWidth: this.state.screenWidth,
        screenHeight: this.state.screenHeight,
        speedMultiplier: getFlags().enemySpeedMultiplier,
      },
    );
    this.runStats.enemies_dodged += result.removedCount;
    this.state.enemies = result.enemies;
    const liveIds = new Set(result.enemies.map((enemy) => enemy.id));
    for (const id of this.nearEnemies) if (!liveIds.has(id)) this.nearEnemies.delete(id);
    for (const id of this.dodgedEnemies) if (!liveIds.has(id)) this.dodgedEnemies.delete(id);
    this.updateScore(result.removedCount);
  }

  private updateScore(removedCount: number): void {
    // 7. Update score - points per enemy despawned, scaled by elapsed time and enemy count
    if (removedCount > 0) {
      const timeMultiplier = 1 + this.state.playTime / 60000; // +1x per minute
      const enemyCountMultiplier = this.getEnemyCountMultiplier();
      let pointsPerEnemy = Math.floor(
        GAME.POINTS_PER_ENEMY * timeMultiplier * enemyCountMultiplier,
      );

      // Apply booster multiplier if active
      if (this.state.activeEffects.multiplier.active) {
        pointsPerEnemy *= this.state.activeEffects.multiplier.value;
      }

      this.state.score += removedCount * pointsPerEnemy;
      this.emit('scoreUpdate', this.state.score);
    }
  }

  private updateActiveEffects(timestamp: number): void {
    // Check shield expiration
    if (
      this.state.activeEffects.shield.active &&
      timestamp > this.state.activeEffects.shield.endTime
    ) {
      this.state.activeEffects.shield.active = false;
    }

    // Check multiplier expiration
    if (
      this.state.activeEffects.multiplier.active &&
      timestamp > this.state.activeEffects.multiplier.endTime
    ) {
      this.state.activeEffects.multiplier.active = false;
      this.state.activeEffects.multiplier.value = 1;
    }

    // Check enlarge expiration
    if (
      this.state.activeEffects.enlarge.active &&
      timestamp > this.state.activeEffects.enlarge.endTime
    ) {
      this.state.activeEffects.enlarge.active = false;
      this.state.activeEffects.enlarge.scale = 1;
    }
  }

  private checkBoosterCollection(): Booster | null {
    const playerRadius = this.state.activeEffects.enlarge.active
      ? GAME.PLAYER_RADIUS * this.state.activeEffects.enlarge.scale
      : GAME.PLAYER_RADIUS;

    for (const booster of this.state.boosters) {
      const distance = Math.hypot(
        booster.position.x - this.state.playerPosition.x,
        booster.position.y - this.state.playerPosition.y,
      );
      if (distance < playerRadius + GAME.BOOSTER_RADIUS) {
        return booster;
      }
    }
    return null;
  }

  private checkDebuffCollection(): Debuff | null {
    const playerRadius = this.state.activeEffects.enlarge.active
      ? GAME.PLAYER_RADIUS * this.state.activeEffects.enlarge.scale
      : GAME.PLAYER_RADIUS;

    for (const debuff of this.state.debuffs) {
      const distance = Math.hypot(
        debuff.position.x - this.state.playerPosition.x,
        debuff.position.y - this.state.playerPosition.y,
      );
      if (distance < playerRadius + GAME.DEBUFF_RADIUS) {
        return debuff;
      }
    }
    return null;
  }

  private getEnemyCountMultiplier(): number {
    const count = this.state.enemies.length;
    if (count >= GAME.SPEED_SCORE_THRESHOLD_HIGH) return GAME.SPEED_SCORE_MULTIPLIER_HIGH;
    if (count >= GAME.SPEED_SCORE_THRESHOLD_MEDIUM) return GAME.SPEED_SCORE_MULTIPLIER_MEDIUM;
    return 1.0;
  }

  private applyBoosterEffect(booster: Booster, timestamp: number): void {
    switch (booster.type) {
      case 'plus':
        // Add bonus points
        this.state.score += GAME.BOOSTER_PLUS_POINTS;
        this.emit('scoreUpdate', this.state.score);
        break;
      case 'shield':
        // Activate shield
        this.state.activeEffects.shield.active = true;
        this.state.activeEffects.shield.endTime = timestamp + GAME.BOOSTER_SHIELD_DURATION;
        break;
      case 'multiplier':
        // Activate multiplier
        this.state.activeEffects.multiplier.active = true;
        this.state.activeEffects.multiplier.endTime = timestamp + GAME.BOOSTER_MULTIPLIER_DURATION;
        this.state.activeEffects.multiplier.value = GAME.BOOSTER_MULTIPLIER_VALUE;
        break;
    }
  }

  private applyDebuffEffect(debuff: Debuff, timestamp: number): void {
    switch (debuff.type) {
      case 'enlarge':
        this.state.activeEffects.enlarge.active = true;
        this.state.activeEffects.enlarge.endTime = timestamp + GAME.DEBUFF_ENLARGE_DURATION;
        this.state.activeEffects.enlarge.scale = GAME.DEBUFF_ENLARGE_SCALE;
        break;
    }
  }

  updateScreenSize(width: number, height: number): void {
    this.state.screenWidth = width;
    this.state.screenHeight = height;
  }
}
