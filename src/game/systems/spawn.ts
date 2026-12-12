import { GAME } from '../constants';
import type {
  Booster,
  BoosterType,
  Debuff,
  Enemy,
  EnemyShape,
  Handedness,
  Position,
  SpawnZone,
  SpeedTier,
} from '../types';

interface SpawnPoint {
  position: Position;
  type: 'corner' | 'edge';
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

function isInExclusionZone(
  x: number,
  y: number,
  screenWidth: number,
  screenHeight: number,
  handedness: Handedness,
): boolean {
  const exclusionX = screenWidth * GAME.EXCLUSION_ZONE_PERCENT;
  const exclusionY = screenHeight * GAME.EXCLUSION_ZONE_PERCENT;

  if (handedness === 'right') {
    // Exclude bottom-right area
    const isBottomRight = x > screenWidth - exclusionX && y > screenHeight - exclusionY;
    const isRightBottomEdge =
      x >= screenWidth - 1 && y > screenHeight - screenHeight * GAME.EXCLUSION_ZONE_PERCENT;
    const isBottomRightEdge =
      y >= screenHeight - 1 && x > screenWidth - screenWidth * GAME.EXCLUSION_ZONE_PERCENT;
    return isBottomRight || isRightBottomEdge || isBottomRightEdge;
  } else {
    // Exclude bottom-left area
    const isBottomLeft = x < exclusionX && y > screenHeight - exclusionY;
    const isLeftBottomEdge =
      x <= 1 && y > screenHeight - screenHeight * GAME.EXCLUSION_ZONE_PERCENT;
    const isBottomLeftEdge = y >= screenHeight - 1 && x < screenWidth * GAME.EXCLUSION_ZONE_PERCENT;
    return isBottomLeft || isLeftBottomEdge || isBottomLeftEdge;
  }
}

function getCornerSpawnPoints(
  screenWidth: number,
  screenHeight: number,
  handedness: Handedness,
): SpawnPoint[] {
  const corners: SpawnPoint[] = [
    { position: { x: 0, y: 0 }, type: 'corner' }, // TL
    { position: { x: screenWidth, y: 0 }, type: 'corner' }, // TR
    { position: { x: 0, y: screenHeight }, type: 'corner' }, // BL
    { position: { x: screenWidth, y: screenHeight }, type: 'corner' }, // BR
  ];

  return corners.filter(
    (c) => !isInExclusionZone(c.position.x, c.position.y, screenWidth, screenHeight, handedness),
  );
}

function getEdgeSpawnPoints(
  screenWidth: number,
  screenHeight: number,
  handedness: Handedness,
): SpawnPoint[] {
  const edges: SpawnPoint[] = [
    // Top edge midpoint
    { position: { x: screenWidth / 2, y: 0 }, type: 'edge' },
    // Bottom edge midpoint
    { position: { x: screenWidth / 2, y: screenHeight }, type: 'edge' },
    // Left edge midpoint
    { position: { x: 0, y: screenHeight / 2 }, type: 'edge' },
    // Right edge midpoint
    { position: { x: screenWidth, y: screenHeight / 2 }, type: 'edge' },
  ];

  return edges.filter(
    (e) => !isInExclusionZone(e.position.x, e.position.y, screenWidth, screenHeight, handedness),
  );
}

function getRandomEdgePoint(
  screenWidth: number,
  screenHeight: number,
  handedness: Handedness,
): Position {
  const maxAttempts = 20;
  for (let i = 0; i < maxAttempts; i++) {
    const edge = Math.floor(Math.random() * 4);
    let x: number, y: number;

    switch (edge) {
      case 0: // Top
        x = Math.random() * screenWidth;
        y = 0;
        break;
      case 1: // Bottom
        x = Math.random() * screenWidth;
        y = screenHeight;
        break;
      case 2: // Left
        x = 0;
        y = Math.random() * screenHeight;
        break;
      default:
        x = screenWidth;
        y = Math.random() * screenHeight;
        break;
    }

    if (!isInExclusionZone(x, y, screenWidth, screenHeight, handedness)) {
      return { x, y };
    }
  }

  // Fallback to top-left if all attempts fail
  return { x: 0, y: 0 };
}

export function getSpawnPosition(
  spawnZone: SpawnZone,
  screenWidth: number,
  screenHeight: number,
  handedness: Handedness,
): Position {
  if (spawnZone === 'corner') {
    const corners = getCornerSpawnPoints(screenWidth, screenHeight, handedness);
    const selected = corners[Math.floor(Math.random() * corners.length)];
    return selected?.position ?? getRandomEdgePoint(screenWidth, screenHeight, handedness);
  } else if (spawnZone === 'edge') {
    const corners = getCornerSpawnPoints(screenWidth, screenHeight, handedness);
    const edges = getEdgeSpawnPoints(screenWidth, screenHeight, handedness);
    const all = [...corners, ...edges];
    const selected = all[Math.floor(Math.random() * all.length)];
    return selected?.position ?? getRandomEdgePoint(screenWidth, screenHeight, handedness);
  } else {
    return getRandomEdgePoint(screenWidth, screenHeight, handedness);
  }
}

function getSpeedTier(playTime: number): { tier: SpeedTier; speed: number } {
  const MEDIUM_UNLOCK_TIME = 8000;
  const FAST_UNLOCK_TIME = 20000;

  // Only slow enemies initially
  if (playTime < MEDIUM_UNLOCK_TIME) {
    return { tier: 'slow', speed: GAME.SPEED_SLOW };
  }

  // Slow + Medium enemies
  if (playTime < FAST_UNLOCK_TIME) {
    // Progressively more medium as time passes
    const mediumFactor = (playTime - MEDIUM_UNLOCK_TIME) / (FAST_UNLOCK_TIME - MEDIUM_UNLOCK_TIME);
    const mediumChance = 0.2 + mediumFactor * 0.3; // 20% -> 50%

    if (Math.random() < mediumChance) {
      return { tier: 'medium', speed: GAME.SPEED_MEDIUM };
    }
    return { tier: 'slow', speed: GAME.SPEED_SLOW };
  }

  // All enemy types available - progressive distribution toward faster
  // At 20s: 50% slow, 35% medium, 15% fast
  // At 60s+: 20% slow, 40% medium, 40% fast
  const progressFactor = Math.min((playTime - FAST_UNLOCK_TIME) / 40000, 1); // 0 to 1 over 40s after unlock

  const slowChance = 0.5 - progressFactor * 0.3; // 50% -> 20%
  const mediumChance = 0.35 + progressFactor * 0.05; // 35% -> 40%
  // fast is the remainder: 15% -> 40%

  const roll = Math.random();

  if (roll < slowChance) {
    return { tier: 'slow', speed: GAME.SPEED_SLOW };
  } else if (roll < slowChance + mediumChance) {
    return { tier: 'medium', speed: GAME.SPEED_MEDIUM };
  } else {
    return { tier: 'fast', speed: GAME.SPEED_FAST };
  }
}

const SHAPES_BY_TIER: Record<SpeedTier, EnemyShape[]> = {
  slow: ['circle', 'hexagon'],
  medium: ['square', 'diamond'],
  fast: ['triangle', 'star'],
};

export function createEnemy(position: Position, currentTime: number, playTime: number): Enemy {
  const { tier, speed } = getSpeedTier(playTime);
  return {
    id: generateId(),
    position,
    heading: 0,
    shape:
      SHAPES_BY_TIER[tier][Math.floor(Math.random() * SHAPES_BY_TIER[tier].length)] ?? 'circle',
    colorVariant: Math.floor(Math.random() * 3),
    jitterAngle: 0,
    lastJitterUpdate: currentTime,
    spawnTime: currentTime,
    speedTier: tier,
    speed,
  };
}

export function shouldSpawn(
  lastSpawnTime: number,
  currentTime: number,
  spawnInterval: number,
  currentEnemies: number,
  maxEnemies: number,
): boolean {
  if (currentEnemies >= maxEnemies) return false;
  return currentTime - lastSpawnTime >= spawnInterval;
}

// Booster spawning
function getRandomBoosterType(): BoosterType {
  const types: BoosterType[] = ['plus', 'shield', 'multiplier'];
  return types[Math.floor(Math.random() * types.length)] ?? 'plus';
}

export function getBoosterSpawnPosition(
  screenWidth: number,
  screenHeight: number,
  playerPosition: Position,
): Position {
  // Spawn boosters in a random position, but not too close to edges or player
  const margin = 80;
  const minDistFromPlayer = 150;

  let x: number, y: number;
  let attempts = 0;

  do {
    x = margin + Math.random() * (screenWidth - margin * 2);
    y = margin + Math.random() * (screenHeight - margin * 2);
    attempts++;
  } while (
    attempts < 20 &&
    Math.hypot(x - playerPosition.x, y - playerPosition.y) < minDistFromPlayer
  );

  return { x, y };
}

export function getDebuffSpawnPosition(
  screenWidth: number,
  screenHeight: number,
  playerPosition: Position,
  boosterPositions: Position[],
): Position {
  const margin = 80;
  const minDistFromPlayer = 150;
  const minDistFromBooster = 150;

  let x: number, y: number;
  let attempts = 0;

  do {
    x = margin + Math.random() * (screenWidth - margin * 2);
    y = margin + Math.random() * (screenHeight - margin * 2);
    attempts++;

    const tooCloseToPlayer =
      Math.hypot(x - playerPosition.x, y - playerPosition.y) < minDistFromPlayer;
    const tooCloseToBooster = boosterPositions.some(
      (b) => Math.hypot(x - b.x, y - b.y) < minDistFromBooster,
    );

    if (!tooCloseToPlayer && !tooCloseToBooster) {
      return { x, y };
    }
  } while (attempts < 20);

  return { x, y };
}

export function createBooster(position: Position, currentTime: number): Booster {
  return {
    id: generateId(),
    position,
    type: getRandomBoosterType(),
    spawnTime: currentTime,
  };
}

export function createDebuff(position: Position, currentTime: number): Debuff {
  return {
    id: generateId(),
    position,
    type: 'enlarge',
    spawnTime: currentTime,
  };
}

export function shouldSpawnBooster(
  lastBoosterSpawnTime: number,
  currentTime: number,
  currentBoosters: number,
): boolean {
  // Only one booster at a time
  if (currentBoosters >= 1) return false;
  return currentTime - lastBoosterSpawnTime >= GAME.BOOSTER_SPAWN_INTERVAL;
}

export function shouldSpawnDebuff(
  playTime: number,
  lastDebuffSpawnTime: number,
  currentTime: number,
  currentDebuffs: number,
): boolean {
  // Only spawn after unlock time
  if (playTime < GAME.DEBUFF_UNLOCK_TIME) return false;
  // Only one debuff at a time
  if (currentDebuffs >= 1) return false;
  return currentTime - lastDebuffSpawnTime >= GAME.DEBUFF_SPAWN_INTERVAL;
}

export function isBoosterExpired(booster: Booster, currentTime: number): boolean {
  return currentTime - booster.spawnTime > GAME.BOOSTER_TTL;
}

export function isDebuffExpired(debuff: Debuff, currentTime: number): boolean {
  return currentTime - debuff.spawnTime > GAME.DEBUFF_TTL;
}
