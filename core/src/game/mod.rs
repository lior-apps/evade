//! Arcade simulation: spawn, movement, collision, difficulty and the tick loop. No rendering.

pub mod arcade;
pub mod collision;
pub mod constants;
pub mod difficulty;
pub mod engine;
pub mod movement;
pub mod rng;
pub mod spawn;
pub mod types;

pub use arcade::Arcade;
pub use engine::GameEngine;
pub use types::{DebugFlags, GameEffect, GameState, Handedness, Position, RunStats};
