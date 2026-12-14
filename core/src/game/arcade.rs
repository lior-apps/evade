//! UniFFI-facing arcade session. Interior mutability so Swift can tick from a display link.

use std::sync::{Mutex, MutexGuard, PoisonError};

use super::constants::{ENEMY_RADIUS, PLAYER_RADIUS};
use super::engine::GameEngine;
use super::types::{GameState, Handedness, RunStats};

/// Rewarded-continue shield duration in ms (matches today's `AD_CONFIG.CONTINUE_SHIELD_DURATION`).
pub const CONTINUE_SHIELD_MS: f64 = 2_000.0;

/// One play session the iOS/Android shells drive.
#[derive(uniffi::Object)]
pub struct Arcade {
    engine: Mutex<GameEngine>,
}

impl Arcade {
    fn lock(&self) -> MutexGuard<'_, GameEngine> {
        self.engine.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

#[uniffi::export]
impl Arcade {
    #[uniffi::constructor]
    #[must_use]
    pub fn new(width: f64, height: f64, handedness: Handedness) -> Self {
        Self {
            engine: Mutex::new(GameEngine::new(width, height, handedness)),
        }
    }

    pub fn resize(&self, width: f64, height: f64) {
        self.lock().resize(width, height);
    }

    pub fn set_player_position(&self, x: f64, y: f64) {
        self.lock().set_player_position(x, y);
    }

    pub fn set_handedness(&self, handedness: Handedness) {
        self.lock().set_handedness(handedness);
    }

    pub fn start(&self, now_ms: f64) {
        let _ = self.lock().start(now_ms);
    }

    pub fn resume(&self, now_ms: f64) {
        let _ = self.lock().resume(now_ms);
    }

    pub fn pause(&self) {
        let _ = self.lock().pause();
    }

    pub fn stop(&self) {
        let _ = self.lock().stop();
    }

    /// After a rewarded continue: clear nearby hazards and grant a short shield.
    pub fn continue_run(&self, now_ms: f64) {
        let _ = self.lock().continue_game(CONTINUE_SHIELD_MS, now_ms);
    }

    /// Advance the simulation; returns the latest state snapshot for drawing.
    #[must_use]
    pub fn tick(&self, now_ms: f64, delta_ms: f64) -> GameState {
        let mut engine = self.lock();
        let _ = engine.update(now_ms, delta_ms);
        engine.state().clone()
    }

    #[must_use]
    pub fn state(&self) -> GameState {
        self.lock().state().clone()
    }

    #[must_use]
    pub fn run_stats(&self) -> RunStats {
        self.lock().run_stats().clone()
    }

    /// Finger lift ends the run without a collision (shell marks game-over UX).
    pub fn finger_lift(&self) {
        let mut engine = self.lock();
        if engine.state().is_running && !engine.state().is_game_over {
            engine.state_mut().is_game_over = true;
            engine.state_mut().is_running = false;
        }
    }
}

#[uniffi::export]
fn evade_player_radius() -> f64 {
    PLAYER_RADIUS
}

#[uniffi::export]
fn evade_enemy_radius() -> f64 {
    ENEMY_RADIUS
}

#[uniffi::export]
fn evade_continue_shield_ms() -> f64 {
    CONTINUE_SHIELD_MS
}

#[cfg(test)]
mod arcade_tests {
    use super::*;

    #[test]
    fn tick_advances_while_running() {
        let arcade = Arcade::new(400.0, 800.0, Handedness::Right);
        arcade.start(0.0);
        arcade.set_player_position(200.0, 400.0);
        arcade.resume(0.0);
        let after = arcade.tick(16.0, 16.0);
        assert!(after.has_started);
        assert!(after.play_time > 0.0);
    }

    #[test]
    fn finger_lift_ends_a_live_run() {
        let arcade = Arcade::new(400.0, 800.0, Handedness::Left);
        arcade.start(0.0);
        arcade.resume(0.0);
        arcade.finger_lift();
        let state = arcade.state();
        assert!(state.is_game_over);
        assert!(!state.is_running);
    }
}
