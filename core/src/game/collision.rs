//! Circle–circle hits for player vs enemies, boosters and debuffs.

use super::constants::{BOOSTER_RADIUS, DEBUFF_RADIUS, ENEMY_RADIUS};
use super::types::{Booster, Debuff, Enemy, Position};

fn distance(a: Position, b: Position) -> f64 {
    let dx = a.x - b.x;
    let dy = a.y - b.y;
    dx.hypot(dy)
}

#[must_use]
pub fn check_enemy(player: Position, enemies: &[Enemy], player_radius: f64) -> Option<usize> {
    let hit = player_radius + ENEMY_RADIUS;
    enemies
        .iter()
        .position(|enemy| distance(player, enemy.position) < hit)
}

#[must_use]
pub fn check_booster(player: Position, boosters: &[Booster], player_radius: f64) -> Option<usize> {
    let hit = player_radius + BOOSTER_RADIUS;
    boosters
        .iter()
        .position(|booster| distance(player, booster.position) < hit)
}

#[must_use]
pub fn check_debuff(player: Position, debuffs: &[Debuff], player_radius: f64) -> Option<usize> {
    let hit = player_radius + DEBUFF_RADIUS;
    debuffs
        .iter()
        .position(|debuff| distance(player, debuff.position) < hit)
}
