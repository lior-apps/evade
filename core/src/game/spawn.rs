//! Spawn positions, enemy/booster/debuff factories and timers.

use super::constants::{
    BOOSTER_SPAWN_INTERVAL, BOOSTER_TTL, DEBUFF_SPAWN_INTERVAL, DEBUFF_TTL, DEBUFF_UNLOCK_TIME,
    EXCLUSION_ZONE_PERCENT, FAST_UNLOCK_TIME, MEDIUM_UNLOCK_TIME, SPEED_FAST, SPEED_MEDIUM, SPEED_SLOW,
};
use super::rng::Rng;
use super::types::{
    Booster, BoosterType, Debuff, DebuffType, Enemy, EnemyShape, Handedness, Position, SpawnZone, SpeedTier,
};

#[expect(clippy::nonminimal_bool, reason = "keep the TypeScript exclusion predicates")]
fn in_exclusion(x: f64, y: f64, width: f64, height: f64, hand: Handedness) -> bool {
    let ex = width * EXCLUSION_ZONE_PERCENT;
    let ey = height * EXCLUSION_ZONE_PERCENT;
    match hand {
        Handedness::Right => {
            (x > width - ex && y > height - ey)
                || (x >= width - 1.0 && y > height - ey)
                || (y >= height - 1.0 && x > width - ex)
        }
        Handedness::Left => {
            (x < ex && y > height - ey) || (x <= 1.0 && y > height - ey) || (y >= height - 1.0 && x < ex)
        }
    }
}

fn corners(width: f64, height: f64, hand: Handedness) -> Vec<Position> {
    [
        Position { x: 0.0, y: 0.0 },
        Position { x: width, y: 0.0 },
        Position { x: 0.0, y: height },
        Position { x: width, y: height },
    ]
    .into_iter()
    .filter(|p| !in_exclusion(p.x, p.y, width, height, hand))
    .collect()
}

fn edge_mids(width: f64, height: f64, hand: Handedness) -> Vec<Position> {
    [
        Position {
            x: width / 2.0,
            y: 0.0,
        },
        Position {
            x: width / 2.0,
            y: height,
        },
        Position {
            x: 0.0,
            y: height / 2.0,
        },
        Position {
            x: width,
            y: height / 2.0,
        },
    ]
    .into_iter()
    .filter(|p| !in_exclusion(p.x, p.y, width, height, hand))
    .collect()
}

fn random_edge(width: f64, height: f64, hand: Handedness, rng: &mut Rng) -> Position {
    for _ in 0..20 {
        let edge = rng.gen_range_usize(4);
        let (x, y) = match edge {
            0 => (rng.next_f64() * width, 0.0),
            1 => (rng.next_f64() * width, height),
            2 => (0.0, rng.next_f64() * height),
            _ => (width, rng.next_f64() * height),
        };
        if !in_exclusion(x, y, width, height, hand) {
            return Position { x, y };
        }
    }
    Position { x: 0.0, y: 0.0 }
}

#[must_use]
pub fn spawn_position(zone: SpawnZone, width: f64, height: f64, hand: Handedness, rng: &mut Rng) -> Position {
    match zone {
        SpawnZone::Corner => {
            let points = corners(width, height, hand);
            points
                .get(rng.gen_range_usize(points.len()))
                .copied()
                .unwrap_or_else(|| random_edge(width, height, hand, rng))
        }
        SpawnZone::Edge => {
            let mut points = corners(width, height, hand);
            points.extend(edge_mids(width, height, hand));
            points
                .get(rng.gen_range_usize(points.len()))
                .copied()
                .unwrap_or_else(|| random_edge(width, height, hand, rng))
        }
        SpawnZone::Any => random_edge(width, height, hand, rng),
    }
}

fn speed_tier(play_time: f64, rng: &mut Rng) -> (SpeedTier, f64) {
    if play_time < MEDIUM_UNLOCK_TIME {
        return (SpeedTier::Slow, SPEED_SLOW);
    }
    if play_time < FAST_UNLOCK_TIME {
        let medium_factor = (play_time - MEDIUM_UNLOCK_TIME) / (FAST_UNLOCK_TIME - MEDIUM_UNLOCK_TIME);
        let medium_chance = 0.2 + medium_factor * 0.3;
        return if rng.next_f64() < medium_chance {
            (SpeedTier::Medium, SPEED_MEDIUM)
        } else {
            (SpeedTier::Slow, SPEED_SLOW)
        };
    }
    let progress = ((play_time - FAST_UNLOCK_TIME) / 40_000.0).clamp(0.0, 1.0);
    let slow_chance = 0.5 - progress * 0.3;
    let medium_chance = 0.35 + progress * 0.05;
    let roll = rng.next_f64();
    if roll < slow_chance {
        (SpeedTier::Slow, SPEED_SLOW)
    } else if roll < slow_chance + medium_chance {
        (SpeedTier::Medium, SPEED_MEDIUM)
    } else {
        (SpeedTier::Fast, SPEED_FAST)
    }
}

fn shape_for(tier: SpeedTier, rng: &mut Rng) -> EnemyShape {
    let shapes: &[EnemyShape] = match tier {
        SpeedTier::Slow => &[EnemyShape::Circle, EnemyShape::Hexagon],
        SpeedTier::Medium => &[EnemyShape::Square, EnemyShape::Diamond],
        SpeedTier::Fast => &[EnemyShape::Triangle, EnemyShape::Star],
    };
    shapes
        .get(rng.gen_range_usize(shapes.len()))
        .copied()
        .unwrap_or(EnemyShape::Circle)
}

#[must_use]
pub fn create_enemy(position: Position, current_time: f64, play_time: f64, rng: &mut Rng) -> Enemy {
    let (tier, speed) = speed_tier(play_time, rng);
    let color = u8::try_from(rng.gen_range_usize(3)).unwrap_or(0);
    Enemy {
        id: format!("e-{}", rng.next_u32()),
        position,
        heading: 0.0,
        shape: shape_for(tier, rng),
        color_variant: color,
        jitter_angle: 0.0,
        last_jitter_update: current_time,
        spawn_time: current_time,
        speed_tier: tier,
        speed,
    }
}

#[must_use]
pub fn should_spawn(last_spawn: f64, now: f64, interval: f64, current: usize, max_enemies: usize) -> bool {
    current < max_enemies && now - last_spawn >= interval
}

#[must_use]
pub fn pickup_position(
    width: f64,
    height: f64,
    player: Position,
    others: &[Position],
    rng: &mut Rng,
) -> Position {
    let margin = 80.0;
    let mut last = Position {
        x: width / 2.0,
        y: height / 2.0,
    };
    for _ in 0..20 {
        let x = margin + rng.next_f64() * (width - margin * 2.0);
        let y = margin + rng.next_f64() * (height - margin * 2.0);
        last = Position { x, y };
        let far_player = (x - player.x).hypot(y - player.y) >= 150.0;
        let far_others = others.iter().all(|p| (x - p.x).hypot(y - p.y) >= 150.0);
        if far_player && far_others {
            return last;
        }
    }
    last
}

#[must_use]
pub fn create_booster(position: Position, current_time: f64, rng: &mut Rng) -> Booster {
    let kinds = [BoosterType::Plus, BoosterType::Shield, BoosterType::Multiplier];
    Booster {
        id: format!("b-{}", rng.next_u32()),
        position,
        kind: kinds
            .get(rng.gen_range_usize(kinds.len()))
            .copied()
            .unwrap_or(BoosterType::Plus),
        spawn_time: current_time,
    }
}

#[must_use]
pub fn create_debuff(position: Position, current_time: f64, rng: &mut Rng) -> Debuff {
    Debuff {
        id: format!("d-{}", rng.next_u32()),
        position,
        kind: DebuffType::Enlarge,
        spawn_time: current_time,
    }
}

#[must_use]
pub fn should_spawn_booster(last: f64, now: f64, current: usize) -> bool {
    current < 1 && now - last >= BOOSTER_SPAWN_INTERVAL
}

#[must_use]
pub fn should_spawn_debuff(play_time: f64, last: f64, now: f64, current: usize) -> bool {
    play_time >= DEBUFF_UNLOCK_TIME && current < 1 && now - last >= DEBUFF_SPAWN_INTERVAL
}

#[must_use]
pub fn booster_expired(booster: &Booster, now: f64) -> bool {
    now - booster.spawn_time > BOOSTER_TTL
}

#[must_use]
pub fn debuff_expired(debuff: &Debuff, now: f64) -> bool {
    now - debuff.spawn_time > DEBUFF_TTL
}
