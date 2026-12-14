//! Time-based difficulty curves.

use super::constants::{
    CORNERS_ONLY_UNTIL, EDGES_UNTIL, FINAL_MAX_ENEMIES, INITIAL_ENEMY_SPEED, INITIAL_JITTER,
    INITIAL_MAX_ENEMIES, INITIAL_SPAWN_INTERVAL, JITTER_SCALE_DURATION, MAX_ENEMIES_SCALE_DURATION,
    MAX_ENEMY_SPEED, MAX_JITTER, MIN_SPAWN_INTERVAL, SPAWN_SCALE_DURATION, SPEED_SCALE_DURATION,
};
use super::types::{DifficultyParams, SpawnZone};

fn lerp(start: f64, end: f64, elapsed: f64, duration: f64) -> f64 {
    let t = (elapsed / duration).clamp(0.0, 1.0);
    start + (end - start) * t
}

#[must_use]
pub fn params(elapsed_time: f64) -> DifficultyParams {
    let max_enemies = lerp(
        INITIAL_MAX_ENEMIES,
        FINAL_MAX_ENEMIES,
        elapsed_time,
        MAX_ENEMIES_SCALE_DURATION,
    )
    .floor()
    .clamp(0.0, FINAL_MAX_ENEMIES);
    DifficultyParams {
        spawn_interval: lerp(
            INITIAL_SPAWN_INTERVAL,
            MIN_SPAWN_INTERVAL,
            elapsed_time,
            SPAWN_SCALE_DURATION,
        ),
        enemy_speed: lerp(
            INITIAL_ENEMY_SPEED,
            MAX_ENEMY_SPEED,
            elapsed_time,
            SPEED_SCALE_DURATION,
        ),
        max_enemies: floor_to_usize(max_enemies),
        jitter_intensity: lerp(INITIAL_JITTER, MAX_JITTER, elapsed_time, JITTER_SCALE_DURATION),
    }
}

fn floor_to_usize(value: f64) -> usize {
    #[expect(
        clippy::as_conversions,
        clippy::cast_possible_truncation,
        clippy::cast_sign_loss,
        reason = "value is clamped to 0..=FINAL_MAX_ENEMIES"
    )]
    {
        value as usize
    }
}

#[must_use]
pub fn spawn_zone(elapsed_time: f64) -> SpawnZone {
    if elapsed_time < CORNERS_ONLY_UNTIL {
        SpawnZone::Corner
    } else if elapsed_time < EDGES_UNTIL {
        SpawnZone::Edge
    } else {
        SpawnZone::Any
    }
}
