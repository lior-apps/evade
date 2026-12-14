//! Simulation types. Positions and times are `f64` (px and ms).

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize, uniffi::Record)]
pub struct Position {
    pub x: f64,
    pub y: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, uniffi::Enum)]
#[serde(rename_all = "lowercase")]
pub enum SpeedTier {
    Slow,
    Medium,
    Fast,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, uniffi::Enum)]
#[serde(rename_all = "lowercase")]
pub enum EnemyShape {
    Circle,
    Hexagon,
    Square,
    Diamond,
    Triangle,
    Star,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, uniffi::Record)]
pub struct Enemy {
    pub id: String,
    pub position: Position,
    pub heading: f64,
    pub shape: EnemyShape,
    pub color_variant: u8,
    pub jitter_angle: f64,
    pub last_jitter_update: f64,
    pub spawn_time: f64,
    pub speed_tier: SpeedTier,
    pub speed: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, uniffi::Enum)]
#[serde(rename_all = "lowercase")]
pub enum BoosterType {
    Plus,
    Shield,
    Multiplier,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, uniffi::Record)]
pub struct Booster {
    pub id: String,
    pub position: Position,
    pub kind: BoosterType,
    pub spawn_time: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, uniffi::Enum)]
#[serde(rename_all = "lowercase")]
pub enum DebuffType {
    Enlarge,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, uniffi::Record)]
pub struct Debuff {
    pub id: String,
    pub position: Position,
    pub kind: DebuffType,
    pub spawn_time: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, uniffi::Record)]
pub struct ActiveEffects {
    pub shield_active: bool,
    pub shield_end_time: f64,
    pub multiplier_active: bool,
    pub multiplier_end_time: f64,
    pub multiplier_value: f64,
    pub enlarge_active: bool,
    pub enlarge_end_time: f64,
    pub enlarge_scale: f64,
}

impl Default for ActiveEffects {
    fn default() -> Self {
        Self {
            shield_active: false,
            shield_end_time: 0.0,
            multiplier_active: false,
            multiplier_end_time: 0.0,
            multiplier_value: 1.0,
            enlarge_active: false,
            enlarge_end_time: 0.0,
            enlarge_scale: 1.0,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, uniffi::Record)]
#[expect(clippy::struct_excessive_bools, reason = "mirrors today's GameState flags")]
pub struct GameState {
    pub is_running: bool,
    pub is_paused: bool,
    pub is_game_over: bool,
    pub has_started: bool,
    pub score: f64,
    pub play_time: f64,
    pub player_position: Position,
    pub enemies: Vec<Enemy>,
    pub boosters: Vec<Booster>,
    pub debuffs: Vec<Debuff>,
    pub active_effects: ActiveEffects,
    pub start_time: f64,
    pub last_spawn_time: f64,
    pub last_booster_spawn_time: f64,
    pub last_debuff_spawn_time: f64,
    pub screen_width: f64,
    pub screen_height: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, uniffi::Enum)]
#[serde(rename_all = "lowercase")]
pub enum Handedness {
    Left,
    Right,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct DifficultyParams {
    pub spawn_interval: f64,
    pub enemy_speed: f64,
    pub max_enemies: usize,
    pub jitter_intensity: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SpawnZone {
    Corner,
    Edge,
    Any,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize, uniffi::Record)]
pub struct DebugFlags {
    pub start_at_seconds: f64,
    pub god_mode: bool,
    pub enemy_speed_multiplier: f64,
}

impl Default for DebugFlags {
    fn default() -> Self {
        Self {
            start_at_seconds: 0.0,
            god_mode: false,
            enemy_speed_multiplier: 1.0,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default, uniffi::Record)]
pub struct RunStats {
    pub enemies_dodged: u32,
    pub close_dodges: u32,
    pub boosters_collected: u32,
    pub debuffs_collected: u32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, uniffi::Record)]
pub struct GameOverInfo {
    pub score: f64,
    pub collision_position: Option<Position>,
    pub enemy_shape: Option<EnemyShape>,
    pub enemy_speed_tier: Option<SpeedTier>,
    pub enemy_color_variant: Option<u8>,
    pub enemy_ttl_percent: Option<f64>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum GameEffect {
    GameOver(GameOverInfo),
    ScoreUpdate(f64),
    StateChange,
    BoosterCollected(BoosterType),
    DebuffCollected(DebuffType),
    CloseDodge(SpeedTier),
}

/// Absolute float compare with a small epsilon (clippy bans `float_cmp`).
#[must_use]
pub fn nearly_eq(a: f64, b: f64) -> bool {
    (a - b).abs() < 1e-9
}
