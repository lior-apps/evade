//! Arcade simulation loop. The shell feeds time and input; this module returns state and effects.

use std::collections::HashSet;

use super::collision::{check_booster, check_debuff, check_enemy};
use super::constants::{
    BOOSTER_MULTIPLIER_DURATION, BOOSTER_MULTIPLIER_VALUE, BOOSTER_PLUS_POINTS, BOOSTER_SHIELD_DURATION,
    CLOSE_DODGE_BAND, DEBUFF_ENLARGE_DURATION, DEBUFF_ENLARGE_SCALE, ENEMY_MAX_TTL, ENEMY_RADIUS,
    FIRST_ENEMY_DELAY, PLAYER_RADIUS, POINTS_PER_ENEMY, SPEED_SCORE_MULTIPLIER_HIGH,
    SPEED_SCORE_MULTIPLIER_MEDIUM, SPEED_SCORE_THRESHOLD_HIGH, SPEED_SCORE_THRESHOLD_MEDIUM,
};
use super::difficulty::{self, params as difficulty_params};
use super::movement::{self, MoveContext};
use super::rng::Rng;
use super::spawn::{self, create_booster, create_debuff, create_enemy, spawn_position};
use super::types::{
    ActiveEffects, BoosterType, DebugFlags, DifficultyParams, GameEffect, GameOverInfo, GameState,
    Handedness, Position, RunStats,
};

pub struct GameEngine {
    state: GameState,
    handedness: Handedness,
    flags: DebugFlags,
    rng: Rng,
    run_stats: RunStats,
    near_enemies: HashSet<String>,
    dodged_enemies: HashSet<String>,
}

impl GameEngine {
    #[must_use]
    pub fn new(width: f64, height: f64, handedness: Handedness) -> Self {
        Self::with_flags(width, height, handedness, DebugFlags::default(), Rng::default())
    }

    #[must_use]
    pub fn with_flags(width: f64, height: f64, handedness: Handedness, flags: DebugFlags, rng: Rng) -> Self {
        Self {
            state: initial_state(width, height, &flags),
            handedness,
            flags,
            rng,
            run_stats: RunStats::default(),
            near_enemies: HashSet::new(),
            dodged_enemies: HashSet::new(),
        }
    }

    #[must_use]
    pub fn state(&self) -> &GameState {
        &self.state
    }

    pub fn state_mut(&mut self) -> &mut GameState {
        &mut self.state
    }

    #[must_use]
    pub fn run_stats(&self) -> &RunStats {
        &self.run_stats
    }

    pub fn set_player_position(&mut self, x: f64, y: f64) {
        self.state.player_position = Position { x, y };
    }

    pub fn set_handedness(&mut self, handedness: Handedness) {
        self.handedness = handedness;
    }

    pub fn set_flags(&mut self, flags: DebugFlags) {
        self.flags = flags;
    }

    pub fn resize(&mut self, width: f64, height: f64) {
        if width <= 0.0 || height <= 0.0 {
            return;
        }
        let sx = width / self.state.screen_width;
        let sy = height / self.state.screen_height;
        let scale = |p: Position| Position {
            x: p.x * sx,
            y: p.y * sy,
        };
        self.state.screen_width = width;
        self.state.screen_height = height;
        self.state.player_position = scale(self.state.player_position);
        for enemy in &mut self.state.enemies {
            enemy.position = scale(enemy.position);
        }
        for booster in &mut self.state.boosters {
            booster.position = scale(booster.position);
        }
        for debuff in &mut self.state.debuffs {
            debuff.position = scale(debuff.position);
        }
    }

    pub fn start(&mut self, now: f64) -> Vec<GameEffect> {
        if self.state.is_running {
            return Vec::new();
        }
        self.run_stats = RunStats::default();
        self.near_enemies.clear();
        self.dodged_enemies.clear();
        self.state = initial_state(self.state.screen_width, self.state.screen_height, &self.flags);
        self.state.is_running = true;
        self.state.is_paused = true;
        self.state.has_started = false;
        self.state.start_time = now;
        self.state.last_spawn_time = now;
        self.state.last_booster_spawn_time = now;
        self.state.last_debuff_spawn_time = now;
        vec![GameEffect::StateChange]
    }

    pub fn resume(&mut self, now: f64) -> Vec<GameEffect> {
        if !self.state.is_running || !self.state.is_paused {
            return Vec::new();
        }
        if !self.state.has_started {
            let interval = difficulty_params(self.state.play_time).spawn_interval;
            self.state.last_spawn_time = now - interval + FIRST_ENEMY_DELAY;
        }
        self.state.is_paused = false;
        self.state.has_started = true;
        vec![GameEffect::StateChange]
    }

    pub fn pause(&mut self) -> Vec<GameEffect> {
        if !self.state.is_running || self.state.is_paused {
            return Vec::new();
        }
        self.state.is_paused = true;
        vec![GameEffect::StateChange]
    }

    pub fn stop(&mut self) -> Vec<GameEffect> {
        self.state.is_running = false;
        vec![GameEffect::StateChange]
    }

    pub fn continue_game(&mut self, shield_duration: f64, now: f64) -> Vec<GameEffect> {
        if !self.state.is_game_over {
            return Vec::new();
        }
        self.state.is_game_over = false;
        self.state.is_running = true;
        self.state.is_paused = true;
        self.state.active_effects.shield_active = true;
        self.state.active_effects.shield_end_time = now + shield_duration;
        self.clear_nearby(100.0);
        vec![GameEffect::StateChange]
    }

    pub fn update(&mut self, now: f64, delta_ms: f64) -> Vec<GameEffect> {
        if !self.state.is_running || self.state.is_paused || self.state.is_game_over {
            return Vec::new();
        }
        self.state.play_time += delta_ms;
        let difficulty = difficulty_params(self.state.play_time);
        self.expire_effects(now);
        let player_radius = self.player_radius();
        let mut effects = Vec::new();
        if self.resolve_collision(player_radius, now, &mut effects) {
            return effects;
        }
        self.track_close_dodges(player_radius, &mut effects);
        self.collect_items(now, &mut effects);
        self.spawn_world(now, &difficulty);
        self.move_world(now, delta_ms, &difficulty, &mut effects);
        effects
    }

    fn player_radius(&self) -> f64 {
        if self.state.active_effects.enlarge_active {
            PLAYER_RADIUS * self.state.active_effects.enlarge_scale
        } else {
            PLAYER_RADIUS
        }
    }

    fn expire_effects(&mut self, now: f64) {
        let fx = &mut self.state.active_effects;
        if fx.shield_active && now > fx.shield_end_time {
            fx.shield_active = false;
        }
        if fx.multiplier_active && now > fx.multiplier_end_time {
            fx.multiplier_active = false;
            fx.multiplier_value = 1.0;
        }
        if fx.enlarge_active && now > fx.enlarge_end_time {
            fx.enlarge_active = false;
            fx.enlarge_scale = 1.0;
        }
    }

    fn resolve_collision(&mut self, player_radius: f64, now: f64, effects: &mut Vec<GameEffect>) -> bool {
        if self.flags.god_mode {
            return false;
        }
        let Some(index) = check_enemy(self.state.player_position, &self.state.enemies, player_radius) else {
            return false;
        };
        if self.state.active_effects.shield_active {
            self.clear_nearby(50.0);
            self.state.active_effects.shield_active = false;
            self.state.active_effects.shield_end_time = 0.0;
            return false;
        }
        let enemy = self.state.enemies.get(index).cloned();
        self.state.is_game_over = true;
        self.state.is_running = false;
        let info = game_over_info(self.state.score, enemy.as_ref(), now);
        effects.push(GameEffect::GameOver(info));
        true
    }

    fn track_close_dodges(&mut self, player_radius: f64, effects: &mut Vec<GameEffect>) {
        let band = player_radius + ENEMY_RADIUS;
        for enemy in &self.state.enemies {
            let dist = (enemy.position.x - self.state.player_position.x)
                .hypot(enemy.position.y - self.state.player_position.y);
            if dist >= band && dist < band + CLOSE_DODGE_BAND {
                self.near_enemies.insert(enemy.id.clone());
            } else if dist >= band + CLOSE_DODGE_BAND
                && self.near_enemies.contains(&enemy.id)
                && !self.dodged_enemies.contains(&enemy.id)
            {
                self.dodged_enemies.insert(enemy.id.clone());
                self.run_stats.close_dodges = self.run_stats.close_dodges.saturating_add(1);
                effects.push(GameEffect::CloseDodge(enemy.speed_tier));
            }
        }
    }

    fn collect_items(&mut self, now: f64, effects: &mut Vec<GameEffect>) {
        let radius = self.player_radius();
        let booster = check_booster(self.state.player_position, &self.state.boosters, radius)
            .and_then(|index| self.state.boosters.get(index).cloned());
        if let Some(booster) = booster {
            apply_booster(&mut self.state, booster.kind, now, effects);
            self.state.boosters.retain(|b| b.id != booster.id);
            self.run_stats.boosters_collected = self.run_stats.boosters_collected.saturating_add(1);
            effects.push(GameEffect::BoosterCollected(booster.kind));
        }
        let debuff = check_debuff(self.state.player_position, &self.state.debuffs, radius)
            .and_then(|index| self.state.debuffs.get(index).cloned());
        if let Some(debuff) = debuff {
            apply_debuff(&mut self.state, now);
            self.state.debuffs.retain(|d| d.id != debuff.id);
            self.run_stats.debuffs_collected = self.run_stats.debuffs_collected.saturating_add(1);
            effects.push(GameEffect::DebuffCollected(debuff.kind));
        }
    }

    fn spawn_world(&mut self, now: f64, difficulty: &DifficultyParams) {
        if spawn::should_spawn(
            self.state.last_spawn_time,
            now,
            difficulty.spawn_interval,
            self.state.enemies.len(),
            difficulty.max_enemies,
        ) {
            let zone = difficulty::spawn_zone(self.state.play_time);
            let position = spawn_position(
                zone,
                self.state.screen_width,
                self.state.screen_height,
                self.handedness,
                &mut self.rng,
            );
            self.state
                .enemies
                .push(create_enemy(position, now, self.state.play_time, &mut self.rng));
            self.state.last_spawn_time = now;
        }
        self.spawn_pickups(now);
    }

    fn spawn_pickups(&mut self, now: f64) {
        if spawn::should_spawn_booster(self.state.last_booster_spawn_time, now, self.state.boosters.len()) {
            let position = spawn::pickup_position(
                self.state.screen_width,
                self.state.screen_height,
                self.state.player_position,
                &[],
                &mut self.rng,
            );
            self.state
                .boosters
                .push(create_booster(position, now, &mut self.rng));
            self.state.last_booster_spawn_time = now;
        }
        if spawn::should_spawn_debuff(
            self.state.play_time,
            self.state.last_debuff_spawn_time,
            now,
            self.state.debuffs.len(),
        ) {
            let others: Vec<Position> = self.state.boosters.iter().map(|b| b.position).collect();
            let position = spawn::pickup_position(
                self.state.screen_width,
                self.state.screen_height,
                self.state.player_position,
                &others,
                &mut self.rng,
            );
            self.state
                .debuffs
                .push(create_debuff(position, now, &mut self.rng));
            self.state.last_debuff_spawn_time = now;
        }
    }

    fn move_world(
        &mut self,
        now: f64,
        delta_ms: f64,
        difficulty: &DifficultyParams,
        effects: &mut Vec<GameEffect>,
    ) {
        self.state.boosters.retain(|b| !spawn::booster_expired(b, now));
        self.state.debuffs.retain(|d| !spawn::debuff_expired(d, now));
        let ctx = MoveContext {
            player: self.state.player_position,
            delta_time: delta_ms,
            current_time: now,
            jitter_intensity: difficulty.jitter_intensity,
            screen_width: self.state.screen_width,
            screen_height: self.state.screen_height,
            speed_multiplier: self.flags.enemy_speed_multiplier,
        };
        let result = movement::update_enemies(&self.state.enemies, &ctx, &mut self.rng);
        self.run_stats.enemies_dodged = self
            .run_stats
            .enemies_dodged
            .saturating_add(u32::try_from(result.removed_count).unwrap_or(0));
        let live: HashSet<String> = result.enemies.iter().map(|e| e.id.clone()).collect();
        self.near_enemies.retain(|id| live.contains(id));
        self.dodged_enemies.retain(|id| live.contains(id));
        self.state.enemies = result.enemies;
        if result.removed_count > 0 {
            let points = score_for_removals(&self.state, result.removed_count);
            self.state.score += points;
            effects.push(GameEffect::ScoreUpdate(self.state.score));
        }
    }

    fn clear_nearby(&mut self, margin: f64) {
        let radius = PLAYER_RADIUS + ENEMY_RADIUS + margin;
        let player = self.state.player_position;
        self.state
            .enemies
            .retain(|enemy| (enemy.position.x - player.x).hypot(enemy.position.y - player.y) > radius);
    }
}

fn initial_state(width: f64, height: f64, flags: &DebugFlags) -> GameState {
    GameState {
        is_running: false,
        is_paused: true,
        is_game_over: false,
        has_started: false,
        score: 0.0,
        play_time: flags.start_at_seconds * 1000.0,
        player_position: Position {
            x: width / 2.0,
            y: height / 2.0,
        },
        enemies: Vec::new(),
        boosters: Vec::new(),
        debuffs: Vec::new(),
        active_effects: ActiveEffects::default(),
        start_time: 0.0,
        last_spawn_time: 0.0,
        last_booster_spawn_time: 0.0,
        last_debuff_spawn_time: 0.0,
        screen_width: width,
        screen_height: height,
    }
}

fn game_over_info(score: f64, enemy: Option<&super::types::Enemy>, now: f64) -> GameOverInfo {
    let Some(enemy) = enemy else {
        return GameOverInfo {
            score,
            collision_position: None,
            enemy_shape: None,
            enemy_speed_tier: None,
            enemy_color_variant: None,
            enemy_ttl_percent: None,
        };
    };
    let ttl = (1.0 - (now - enemy.spawn_time) / ENEMY_MAX_TTL).max(0.0);
    GameOverInfo {
        score,
        collision_position: Some(enemy.position),
        enemy_shape: Some(enemy.shape),
        enemy_speed_tier: Some(enemy.speed_tier),
        enemy_color_variant: Some(enemy.color_variant),
        enemy_ttl_percent: Some(ttl),
    }
}

fn apply_booster(state: &mut GameState, kind: BoosterType, now: f64, effects: &mut Vec<GameEffect>) {
    match kind {
        BoosterType::Plus => {
            state.score += BOOSTER_PLUS_POINTS;
            effects.push(GameEffect::ScoreUpdate(state.score));
        }
        BoosterType::Shield => {
            state.active_effects.shield_active = true;
            state.active_effects.shield_end_time = now + BOOSTER_SHIELD_DURATION;
        }
        BoosterType::Multiplier => {
            state.active_effects.multiplier_active = true;
            state.active_effects.multiplier_end_time = now + BOOSTER_MULTIPLIER_DURATION;
            state.active_effects.multiplier_value = BOOSTER_MULTIPLIER_VALUE;
        }
    }
}

fn apply_debuff(state: &mut GameState, now: f64) {
    state.active_effects.enlarge_active = true;
    state.active_effects.enlarge_end_time = now + DEBUFF_ENLARGE_DURATION;
    state.active_effects.enlarge_scale = DEBUFF_ENLARGE_SCALE;
}

fn score_for_removals(state: &GameState, removed: usize) -> f64 {
    let time_multiplier = 1.0 + state.play_time / 60_000.0;
    let count_multiplier = enemy_count_multiplier(state.enemies.len());
    let mut points = (POINTS_PER_ENEMY * time_multiplier * count_multiplier).floor();
    if state.active_effects.multiplier_active {
        points *= state.active_effects.multiplier_value;
    }
    points * f64::from(u32::try_from(removed).unwrap_or(0))
}

fn enemy_count_multiplier(count: usize) -> f64 {
    if count >= SPEED_SCORE_THRESHOLD_HIGH {
        SPEED_SCORE_MULTIPLIER_HIGH
    } else if count >= SPEED_SCORE_THRESHOLD_MEDIUM {
        SPEED_SCORE_MULTIPLIER_MEDIUM
    } else {
        1.0
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::game::constants::{self, ENEMY_RADIUS};
    use crate::game::types::{Enemy, EnemyShape, SpeedTier, nearly_eq};

    fn step(enemies: Vec<Enemy>, target: Position, time: f64, delta: f64) -> movement::UpdateEnemiesResult {
        let mut rng = Rng::new(1);
        let ctx = MoveContext {
            player: target,
            delta_time: delta,
            current_time: time,
            jitter_intensity: 0.0,
            screen_width: 1000.0,
            screen_height: 1000.0,
            speed_multiplier: 1.0,
        };
        movement::update_enemies(&enemies, &ctx, &mut rng)
    }

    fn sample_enemy() -> Enemy {
        Enemy {
            id: "enemy".into(),
            position: Position { x: 100.0, y: 100.0 },
            heading: 0.0,
            shape: EnemyShape::Circle,
            color_variant: 0,
            jitter_angle: 0.0,
            last_jitter_update: 0.0,
            spawn_time: 0.0,
            speed_tier: SpeedTier::Slow,
            speed: 100.0,
        }
    }

    #[test]
    fn enemies_lock_heading_survive_and_score_beyond_radius() {
        let enemy = sample_enemy();
        let tracking = step(vec![enemy.clone()], Position { x: 100.0, y: 500.0 }, 500.0, 100.0);
        assert!(
            tracking
                .enemies
                .first()
                .is_some_and(|e| nearly_eq(e.position.y, 110.0))
        );
        let locked = step(tracking.enemies, Position { x: 500.0, y: 100.0 }, 1100.0, 100.0);
        assert!(
            locked
                .enemies
                .first()
                .is_some_and(|e| nearly_eq(e.position.x, 100.0) && nearly_eq(e.position.y, 120.0))
        );
        let alive = step(locked.enemies, Position { x: 0.0, y: 0.0 }, 4500.0, 100.0);
        assert_eq!(alive.removed_count, 0);
        let edge = Enemy {
            position: Position {
                x: 1000.0 + ENEMY_RADIUS,
                y: 100.0,
            },
            ..enemy.clone()
        };
        assert_eq!(
            step(vec![edge.clone()], Position { x: 0.0, y: 0.0 }, 4500.0, 0.0).removed_count,
            0
        );
        assert_eq!(
            step(vec![edge], Position { x: 0.0, y: 0.0 }, 4500.0, 100.0).removed_count,
            1
        );
        assert_eq!(
            step(vec![enemy], Position { x: 0.0, y: 0.0 }, ENEMY_MAX_TTL + 1.0, 0.0).removed_count,
            1
        );
    }

    #[test]
    #[expect(
        clippy::too_many_lines,
        clippy::cognitive_complexity,
        reason = "ports one enemy-movement.test.cjs case"
    )]
    fn engine_debug_flags_spawn_score_resize_and_fatal_collision() {
        let flags = DebugFlags {
            start_at_seconds: 30.0,
            god_mode: true,
            enemy_speed_multiplier: 2.0,
        };
        let mut engine = GameEngine::with_flags(1000.0, 1000.0, Handedness::Right, flags, Rng::new(7));
        let _ = engine.start(5000.0);
        let _ = engine.resume(5000.0);
        assert!(nearly_eq(engine.state().play_time, 30_000.0));
        let _ = engine.update(5200.0, 200.0);
        assert_eq!(engine.state().enemies.len(), 0);
        let _ = engine.update(5300.0, 100.0);
        assert_eq!(engine.state().enemies.len(), 1);
        let player = engine.state().player_position;
        if let Some(enemy) = engine.state_mut().enemies.first_mut() {
            enemy.position = player;
            enemy.spawn_time = 0.0;
            enemy.heading = 0.0;
            enemy.speed = 100.0;
        }
        let _ = engine.update(5400.0, 100.0);
        assert!(!engine.state().is_game_over);
        let enemy_x = engine.state().enemies.first().map(|e| e.position.x);
        assert!(enemy_x.is_some_and(|x| nearly_eq(x, player.x + 20.0)));
        if let Some(enemy) = engine.state_mut().enemies.first_mut() {
            enemy.position.x = 1000.0 + ENEMY_RADIUS;
        }
        let _ = engine.update(5500.0, 100.0);
        assert_eq!(engine.state().enemies.len(), 0);
        assert!(engine.state().score > 0.0);
        let score = engine.state().score;
        let play_time = engine.state().play_time;
        let position = engine.state().player_position;
        engine.resize(720.0, 960.0);
        assert!(nearly_eq(engine.state().score, score));
        assert!(nearly_eq(engine.state().play_time, play_time));
        assert!(engine.state().has_started);
        assert!(nearly_eq(engine.state().player_position.x, position.x * 0.72));
        assert!(nearly_eq(engine.state().player_position.y, position.y * 0.96));
        engine.resize(1000.0, 1000.0);

        engine.set_flags(DebugFlags {
            start_at_seconds: 30.0,
            god_mode: false,
            enemy_speed_multiplier: 2.0,
        });
        let fatal = create_enemy(
            engine.state().player_position,
            5500.0,
            engine.state().play_time,
            &mut engine.rng,
        );
        engine.state_mut().enemies = vec![fatal];
        let effects = engine.update(5600.0, 100.0);
        assert!(engine.state().is_game_over);
        assert!(effects.iter().any(|e| matches!(e, GameEffect::GameOver(_))));
    }

    #[test]
    fn fatal_collision_preserves_shape_variant_and_ttl() {
        let mut engine = GameEngine::with_flags(
            1000.0,
            1000.0,
            Handedness::Right,
            DebugFlags::default(),
            Rng::new(3),
        );
        let _ = engine.start(5000.0);
        let _ = engine.resume(5000.0);
        let mut enemy = create_enemy(engine.state().player_position, 5000.0, 0.0, &mut engine.rng);
        enemy.shape = EnemyShape::Star;
        enemy.speed_tier = SpeedTier::Fast;
        enemy.color_variant = 2;
        engine.state_mut().enemies = vec![enemy];
        let effects = engine.update(5200.0, 200.0);
        let info = effects.into_iter().find_map(|effect| match effect {
            GameEffect::GameOver(info) => Some(info),
            _ => None,
        });
        assert!(info.is_some());
        let info = info.unwrap_or(GameOverInfo {
            score: 0.0,
            collision_position: None,
            enemy_shape: None,
            enemy_speed_tier: None,
            enemy_color_variant: None,
            enemy_ttl_percent: None,
        });
        assert_eq!(info.enemy_shape, Some(EnemyShape::Star));
        assert_eq!(info.enemy_speed_tier, Some(SpeedTier::Fast));
        assert_eq!(info.enemy_color_variant, Some(2));
        assert!(
            info.enemy_ttl_percent
                .is_some_and(|p| nearly_eq(p, 1.0 - 200.0 / ENEMY_MAX_TTL))
        );
    }

    #[test]
    fn same_seed_full_tick_is_deterministic() {
        let run = |seed: u32| {
            let mut engine = GameEngine::with_flags(
                720.0,
                1280.0,
                Handedness::Right,
                DebugFlags::default(),
                Rng::new(seed),
            );
            let _ = engine.start(0.0);
            let _ = engine.resume(0.0);
            let mut now = 0.0;
            for _ in 0..90 {
                now += 16.0;
                let _ = engine.update(now, 16.0);
            }
            (
                engine.state().score,
                engine.state().play_time,
                engine.state().enemies.len(),
                engine.state().boosters.len(),
                engine.state().debuffs.len(),
                engine
                    .state()
                    .enemies
                    .iter()
                    .map(|e| (e.id.clone(), e.position.x, e.position.y, e.heading))
                    .collect::<Vec<_>>(),
            )
        };
        let a = run(0x00C0_FFEE);
        let b = run(0x00C0_FFEE);
        assert_eq!(a.2, b.2);
        assert_eq!(a.3, b.3);
        assert_eq!(a.4, b.4);
        assert_eq!(a.5, b.5);
        assert!(nearly_eq(a.0, b.0));
        assert!(nearly_eq(a.1, b.1));
        assert_ne!(run(0x00C0_FFEE).5, run(0x0BAD).5);
    }

    #[test]
    fn rust_game_constants_match_js_file() {
        let js = include_str!("../../../src/game/constants.ts");
        for (name, rust_value) in js_rust_constant_pairs() {
            let needle = format!("{name}:");
            let rest = js.split(&needle).nth(1);
            assert!(rest.is_some(), "missing {name} in JS constants");
            let token = rest
                .unwrap_or("")
                .split([',', '/', '\n'])
                .next()
                .unwrap_or("")
                .trim();
            let js_value: Result<f64, _> = token.parse();
            assert!(js_value.is_ok(), "parse {name}: {token}");
            let js_value = js_value.unwrap_or(f64::NAN);
            assert!(
                nearly_eq(js_value, rust_value),
                "{name}: js={js_value} rust={rust_value}"
            );
        }
        assert!(js.contains("} as const"));
    }

    #[expect(clippy::too_many_lines, reason = "one row per GAME constant shared with JS")]
    fn js_rust_constant_pairs() -> Vec<(&'static str, f64)> {
        vec![
            ("PLAYER_RADIUS", constants::PLAYER_RADIUS),
            ("ENEMY_RADIUS", constants::ENEMY_RADIUS),
            ("POINTS_PER_ENEMY", constants::POINTS_PER_ENEMY),
            (
                "SPEED_SCORE_THRESHOLD_MEDIUM",
                f64::from(u32::try_from(constants::SPEED_SCORE_THRESHOLD_MEDIUM).unwrap_or(0)),
            ),
            (
                "SPEED_SCORE_THRESHOLD_HIGH",
                f64::from(u32::try_from(constants::SPEED_SCORE_THRESHOLD_HIGH).unwrap_or(0)),
            ),
            (
                "SPEED_SCORE_MULTIPLIER_MEDIUM",
                constants::SPEED_SCORE_MULTIPLIER_MEDIUM,
            ),
            (
                "SPEED_SCORE_MULTIPLIER_HIGH",
                constants::SPEED_SCORE_MULTIPLIER_HIGH,
            ),
            ("FIRST_ENEMY_DELAY", constants::FIRST_ENEMY_DELAY),
            ("INITIAL_SPAWN_INTERVAL", constants::INITIAL_SPAWN_INTERVAL),
            ("MIN_SPAWN_INTERVAL", constants::MIN_SPAWN_INTERVAL),
            ("SPAWN_SCALE_DURATION", constants::SPAWN_SCALE_DURATION),
            ("SPEED_SLOW", constants::SPEED_SLOW),
            ("SPEED_MEDIUM", constants::SPEED_MEDIUM),
            ("SPEED_FAST", constants::SPEED_FAST),
            ("INITIAL_ENEMY_SPEED", constants::INITIAL_ENEMY_SPEED),
            ("MAX_ENEMY_SPEED", constants::MAX_ENEMY_SPEED),
            ("SPEED_SCALE_DURATION", constants::SPEED_SCALE_DURATION),
            ("INITIAL_MAX_ENEMIES", constants::INITIAL_MAX_ENEMIES),
            ("FINAL_MAX_ENEMIES", constants::FINAL_MAX_ENEMIES),
            (
                "MAX_ENEMIES_SCALE_DURATION",
                constants::MAX_ENEMIES_SCALE_DURATION,
            ),
            ("INITIAL_JITTER", constants::INITIAL_JITTER),
            ("MAX_JITTER", constants::MAX_JITTER),
            ("JITTER_SCALE_DURATION", constants::JITTER_SCALE_DURATION),
            ("JITTER_UPDATE_INTERVAL", constants::JITTER_UPDATE_INTERVAL),
            ("CORNERS_ONLY_UNTIL", constants::CORNERS_ONLY_UNTIL),
            ("EDGES_UNTIL", constants::EDGES_UNTIL),
            ("ENEMY_TRACKING_DURATION", constants::ENEMY_TRACKING_DURATION),
            ("ENEMY_MAX_TTL", constants::ENEMY_MAX_TTL),
            ("EXCLUSION_ZONE_PERCENT", constants::EXCLUSION_ZONE_PERCENT),
            ("BOOSTER_RADIUS", constants::BOOSTER_RADIUS),
            ("BOOSTER_SPAWN_INTERVAL", constants::BOOSTER_SPAWN_INTERVAL),
            ("BOOSTER_TTL", constants::BOOSTER_TTL),
            ("BOOSTER_PLUS_POINTS", constants::BOOSTER_PLUS_POINTS),
            ("BOOSTER_SHIELD_DURATION", constants::BOOSTER_SHIELD_DURATION),
            (
                "BOOSTER_MULTIPLIER_DURATION",
                constants::BOOSTER_MULTIPLIER_DURATION,
            ),
            ("BOOSTER_MULTIPLIER_VALUE", constants::BOOSTER_MULTIPLIER_VALUE),
            ("DEBUFF_RADIUS", constants::DEBUFF_RADIUS),
            ("DEBUFF_SPAWN_INTERVAL", constants::DEBUFF_SPAWN_INTERVAL),
            ("DEBUFF_TTL", constants::DEBUFF_TTL),
            ("DEBUFF_UNLOCK_TIME", constants::DEBUFF_UNLOCK_TIME),
            ("DEBUFF_ENLARGE_DURATION", constants::DEBUFF_ENLARGE_DURATION),
            ("DEBUFF_ENLARGE_SCALE", constants::DEBUFF_ENLARGE_SCALE),
        ]
    }
}

#[cfg(test)]
mod proptests {
    use super::*;
    use crate::game::constants::{ENEMY_RADIUS, FINAL_MAX_ENEMIES, INITIAL_MAX_ENEMIES, PLAYER_RADIUS};
    use crate::game::rng::Rng as GameRng;
    use proptest::prelude::*;

    proptest! {
        #![proptest_config(ProptestConfig::with_cases(32))]

        #[test]
        fn score_non_negative_radii_positive_and_enemy_cap(
            seed in any::<u32>(),
            ticks in 1_usize..60,
        ) {
            prop_assert!(PLAYER_RADIUS > 0.0);
            prop_assert!(ENEMY_RADIUS > 0.0);
            prop_assert!(FINAL_MAX_ENEMIES >= INITIAL_MAX_ENEMIES);

            let mut engine = GameEngine::with_flags(
                1000.0,
                1000.0,
                Handedness::Right,
                DebugFlags {
                    start_at_seconds: 45.0,
                    god_mode: true,
                    enemy_speed_multiplier: 1.0,
                },
                GameRng::new(seed),
            );
            let _ = engine.start(0.0);
            let _ = engine.resume(0.0);
            let mut now = 0.0;
            for _ in 0..ticks {
                now += 16.0;
                let _ = engine.update(now, 16.0);
                prop_assert!(engine.state().score >= 0.0);
                let count = f64::from(u32::try_from(engine.state().enemies.len()).unwrap_or(u32::MAX));
                prop_assert!(count <= FINAL_MAX_ENEMIES + 1.0);
            }
        }
    }
}
