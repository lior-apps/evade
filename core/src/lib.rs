//! Evade's rules, shared by the iOS and Android apps: the shard ledger and commerce state, cosmetics, progress
//! records, the `AsyncStorage` migrator and the arcade simulation. Pure: the platform reads input, stores files,
//! plays audio and draws; time and ids arrive as arguments.
#![forbid(unsafe_code)]

pub mod commerce;
pub mod cosmetics;
pub mod evade;
pub mod game;
pub mod ledger;
pub mod migrate;
pub mod progress;
pub mod records;

mod ffi;

uniffi::setup_scaffolding!();
