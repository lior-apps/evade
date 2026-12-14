//! Tiny LCG so spawn/jitter can be deterministic in tests.

#[derive(Debug, Clone)]
pub struct Rng {
    state: u32,
}

impl Rng {
    #[must_use]
    pub const fn new(seed: u32) -> Self {
        Self { state: seed }
    }

    pub fn next_u32(&mut self) -> u32 {
        self.state = self.state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        self.state
    }

    /// `0.0..1.0`
    pub fn next_f64(&mut self) -> f64 {
        f64::from(self.next_u32()) / f64::from(u32::MAX)
    }

    pub fn gen_range_usize(&mut self, len: usize) -> usize {
        if len == 0 {
            return 0;
        }
        usize::try_from(self.next_u32()).unwrap_or(0) % len
    }
}

impl Default for Rng {
    fn default() -> Self {
        Self::new(0xE2ADE_u32)
    }
}
