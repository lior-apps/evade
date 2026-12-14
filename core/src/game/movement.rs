//! Enemy steering, jitter and despawn.

use super::constants::{ENEMY_MAX_TTL, ENEMY_RADIUS, ENEMY_TRACKING_DURATION, JITTER_UPDATE_INTERVAL};
use super::rng::Rng;
use super::types::{Enemy, Position};

const TAU: f64 = std::f64::consts::PI * 2.0;

fn degrees_to_radians(degrees: f64) -> f64 {
    degrees * (std::f64::consts::PI / 180.0)
}

fn normalize_angle(mut angle: f64) -> f64 {
    while angle > std::f64::consts::PI {
        angle -= TAU;
    }
    while angle < -std::f64::consts::PI {
        angle += TAU;
    }
    angle
}

#[must_use]
pub fn update_jitter(enemy: &Enemy, current_time: f64, jitter_intensity: f64, rng: &mut Rng) -> Enemy {
    if current_time - enemy.last_jitter_update < JITTER_UPDATE_INTERVAL {
        return enemy.clone();
    }
    let jitter_range = degrees_to_radians(jitter_intensity);
    let new_jitter = (rng.next_f64() - 0.5) * 2.0 * jitter_range;
    Enemy {
        jitter_angle: new_jitter,
        last_jitter_update: current_time,
        ..enemy.clone()
    }
}

#[must_use]
pub fn move_enemy(enemy: &Enemy, player: Position, delta_time: f64, speed: f64, tracking: bool) -> Enemy {
    let dx = player.x - enemy.position.x;
    let dy = player.y - enemy.position.y;
    let base = dy.atan2(dx);
    let final_angle = if tracking {
        normalize_angle(base + enemy.jitter_angle)
    } else {
        enemy.heading
    };
    let distance = speed * (delta_time / 1000.0);
    Enemy {
        position: Position {
            x: enemy.position.x + final_angle.cos() * distance,
            y: enemy.position.y + final_angle.sin() * distance,
        },
        heading: final_angle,
        ..enemy.clone()
    }
}

#[must_use]
pub fn is_offscreen(enemy: &Enemy, screen_width: f64, screen_height: f64) -> bool {
    let buffer = ENEMY_RADIUS;
    enemy.position.x < -buffer
        || enemy.position.x > screen_width + buffer
        || enemy.position.y < -buffer
        || enemy.position.y > screen_height + buffer
}

#[must_use]
pub fn is_expired(enemy: &Enemy, current_time: f64) -> bool {
    current_time - enemy.spawn_time > ENEMY_MAX_TTL
}

pub struct MoveContext {
    pub player: Position,
    pub delta_time: f64,
    pub current_time: f64,
    pub jitter_intensity: f64,
    pub screen_width: f64,
    pub screen_height: f64,
    pub speed_multiplier: f64,
}

pub struct UpdateEnemiesResult {
    pub enemies: Vec<Enemy>,
    pub removed_count: usize,
}

#[must_use]
pub fn update_enemies(enemies: &[Enemy], ctx: &MoveContext, rng: &mut Rng) -> UpdateEnemiesResult {
    let moved: Vec<Enemy> = enemies.iter().map(|enemy| step_enemy(enemy, ctx, rng)).collect();
    let remaining: Vec<Enemy> = moved
        .iter()
        .filter(|enemy| {
            !is_offscreen(enemy, ctx.screen_width, ctx.screen_height) && !is_expired(enemy, ctx.current_time)
        })
        .cloned()
        .collect();
    UpdateEnemiesResult {
        removed_count: moved.len().saturating_sub(remaining.len()),
        enemies: remaining,
    }
}

fn step_enemy(enemy: &Enemy, ctx: &MoveContext, rng: &mut Rng) -> Enemy {
    let tracking = ctx.current_time - enemy.spawn_time < ENEMY_TRACKING_DURATION;
    let with_jitter = if tracking {
        update_jitter(enemy, ctx.current_time, ctx.jitter_intensity, rng)
    } else {
        enemy.clone()
    };
    move_enemy(
        &with_jitter,
        ctx.player,
        ctx.delta_time,
        enemy.speed * ctx.speed_multiplier,
        tracking,
    )
}
