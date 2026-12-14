//! Balance values from today's `GAME` object. Units: ms for intervals, px/s for speed, degrees for jitter.

pub const PLAYER_RADIUS: f64 = 36.0;
pub const ENEMY_RADIUS: f64 = 22.0;

pub const POINTS_PER_ENEMY: f64 = 10.0;
pub const SPEED_SCORE_THRESHOLD_MEDIUM: usize = 4;
pub const SPEED_SCORE_THRESHOLD_HIGH: usize = 7;
pub const SPEED_SCORE_MULTIPLIER_MEDIUM: f64 = 1.5;
pub const SPEED_SCORE_MULTIPLIER_HIGH: f64 = 2.0;

pub const FIRST_ENEMY_DELAY: f64 = 300.0;
pub const INITIAL_SPAWN_INTERVAL: f64 = 900.0;
pub const MIN_SPAWN_INTERVAL: f64 = 300.0;
pub const SPAWN_SCALE_DURATION: f64 = 45_000.0;

pub const SPEED_SLOW: f64 = 112.0;
pub const SPEED_MEDIUM: f64 = 196.0;
pub const SPEED_FAST: f64 = 308.0;

pub const INITIAL_ENEMY_SPEED: f64 = 140.0;
pub const MAX_ENEMY_SPEED: f64 = 420.0;
pub const SPEED_SCALE_DURATION: f64 = 60_000.0;

pub const INITIAL_MAX_ENEMIES: f64 = 6.0;
pub const FINAL_MAX_ENEMIES: f64 = 12.0;
pub const MAX_ENEMIES_SCALE_DURATION: f64 = 60_000.0;

pub const INITIAL_JITTER: f64 = 10.0;
pub const MAX_JITTER: f64 = 25.0;
pub const JITTER_SCALE_DURATION: f64 = 45_000.0;
pub const JITTER_UPDATE_INTERVAL: f64 = 200.0;

pub const CORNERS_ONLY_UNTIL: f64 = 3_000.0;
pub const EDGES_UNTIL: f64 = 12_000.0;

pub const ENEMY_TRACKING_DURATION: f64 = 1_000.0;
pub const ENEMY_MAX_TTL: f64 = 10_000.0;

pub const EXCLUSION_ZONE_PERCENT: f64 = 0.4;

pub const BOOSTER_RADIUS: f64 = 28.0;
pub const BOOSTER_SPAWN_INTERVAL: f64 = 8_000.0;
pub const BOOSTER_TTL: f64 = 5_000.0;
pub const BOOSTER_PLUS_POINTS: f64 = 10.0;
pub const BOOSTER_SHIELD_DURATION: f64 = 3_000.0;
pub const BOOSTER_MULTIPLIER_DURATION: f64 = 5_000.0;
pub const BOOSTER_MULTIPLIER_VALUE: f64 = 3.0;

pub const DEBUFF_RADIUS: f64 = 28.0;
pub const DEBUFF_SPAWN_INTERVAL: f64 = 12_000.0;
pub const DEBUFF_TTL: f64 = 5_000.0;
pub const DEBUFF_UNLOCK_TIME: f64 = 30_000.0;
pub const DEBUFF_ENLARGE_DURATION: f64 = 3_000.0;
pub const DEBUFF_ENLARGE_SCALE: f64 = 1.2;

pub const CLOSE_DODGE_BAND: f64 = 20.0;
pub const MEDIUM_UNLOCK_TIME: f64 = 8_000.0;
pub const FAST_UNLOCK_TIME: f64 = 20_000.0;
