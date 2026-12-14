//! Cosmetic catalog: ids, prices and defaults. Paint values stay in the UI shells.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, uniffi::Enum)]
#[serde(rename_all = "camelCase")]
pub enum CosmeticCategory {
    PlayerColor,
    PlayerShape,
    PlayerTrail,
    PlayerGlow,
    EnemyTheme,
    BackgroundTheme,
}

impl CosmeticCategory {
    pub const ALL: [Self; 6] = [
        Self::PlayerColor,
        Self::PlayerShape,
        Self::PlayerTrail,
        Self::PlayerGlow,
        Self::EnemyTheme,
        Self::BackgroundTheme,
    ];

    #[must_use]
    pub const fn wire_name(self) -> &'static str {
        match self {
            Self::PlayerColor => "playerColor",
            Self::PlayerShape => "playerShape",
            Self::PlayerTrail => "playerTrail",
            Self::PlayerGlow => "playerGlow",
            Self::EnemyTheme => "enemyTheme",
            Self::BackgroundTheme => "backgroundTheme",
        }
    }

    #[must_use]
    pub fn parse(raw: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|category| category.wire_name() == raw)
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, uniffi::Record)]
pub struct CosmeticItem {
    pub id: String,
    pub category: String,
    pub name: String,
    pub price: u32,
}

#[must_use]
pub fn default_owned(category: CosmeticCategory) -> &'static str {
    match category {
        CosmeticCategory::PlayerColor => "green",
        CosmeticCategory::PlayerShape => "circle",
        CosmeticCategory::PlayerTrail | CosmeticCategory::PlayerGlow => "none",
        CosmeticCategory::EnemyTheme => "classic",
        CosmeticCategory::BackgroundTheme => "dark",
    }
}

#[must_use]
pub fn items(category: CosmeticCategory) -> Vec<CosmeticItem> {
    catalog()
        .into_iter()
        .filter(|item| item.category == category.wire_name())
        .collect()
}

#[must_use]
pub fn find(category: CosmeticCategory, id: &str) -> Option<CosmeticItem> {
    items(category).into_iter().find(|item| item.id == id)
}

#[must_use]
pub fn catalog() -> Vec<CosmeticItem> {
    let mut out = Vec::with_capacity(40);
    push_color(&mut out);
    push_shape(&mut out);
    push_trail(&mut out);
    push_glow(&mut out);
    push_enemy(&mut out);
    push_background(&mut out);
    out
}

fn item(category: CosmeticCategory, id: &str, name: &str, price: u32) -> CosmeticItem {
    CosmeticItem {
        id: id.to_owned(),
        category: category.wire_name().to_owned(),
        name: name.to_owned(),
        price,
    }
}

fn push_color(out: &mut Vec<CosmeticItem>) {
    let cat = CosmeticCategory::PlayerColor;
    for (id, name, price) in [
        ("green", "Emerald", 0),
        ("cyan", "Cyan", 100),
        ("pink", "Hot Pink", 100),
        ("orange", "Blaze", 150),
        ("purple", "Violet", 150),
        ("gold", "Gold", 200),
        ("ice", "Ice Blue", 200),
        ("lime", "Lime", 150),
        ("coral", "Coral", 150),
        ("violet", "Deep Violet", 200),
    ] {
        out.push(item(cat, id, name, price));
    }
}

fn push_shape(out: &mut Vec<CosmeticItem>) {
    let cat = CosmeticCategory::PlayerShape;
    for (id, name, price) in [
        ("circle", "Circle", 0),
        ("square", "Square", 150),
        ("triangle", "Triangle", 200),
        ("hexagon", "Hexagon", 250),
        ("star", "Star", 300),
    ] {
        out.push(item(cat, id, name, price));
    }
}

fn push_trail(out: &mut Vec<CosmeticItem>) {
    let cat = CosmeticCategory::PlayerTrail;
    for (id, name, price) in [
        ("none", "None", 0),
        ("particle", "Particle", 300),
        ("ghost", "Ghost", 400),
        ("rainbow", "Rainbow", 500),
        ("fire", "Fire", 600),
    ] {
        out.push(item(cat, id, name, price));
    }
}

fn push_glow(out: &mut Vec<CosmeticItem>) {
    let cat = CosmeticCategory::PlayerGlow;
    for (id, name, price) in [
        ("none", "None", 0),
        ("pulse", "Pulse", 200),
        ("constant", "Constant", 300),
        ("rgb", "RGB Cycle", 500),
    ] {
        out.push(item(cat, id, name, price));
    }
}

fn push_enemy(out: &mut Vec<CosmeticItem>) {
    let cat = CosmeticCategory::EnemyTheme;
    for (id, name, price) in [
        ("classic", "Classic", 0),
        ("neon", "Neon", 500),
        ("retro", "Retro", 600),
        ("minimal", "Minimal", 500),
        ("spooky", "Spooky", 700),
    ] {
        out.push(item(cat, id, name, price));
    }
}

fn push_background(out: &mut Vec<CosmeticItem>) {
    let cat = CosmeticCategory::BackgroundTheme;
    for (id, name, price) in [
        ("dark", "Dark", 0),
        ("void", "Void", 600),
        ("synthwave", "Synthwave", 800),
        ("ocean", "Ocean", 700),
        ("sunset", "Sunset", 800),
    ] {
        out.push(item(cat, id, name, price));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_are_free_and_catalog_covers_six_categories() {
        for category in CosmeticCategory::ALL {
            let free = find(category, default_owned(category));
            assert_eq!(free.map(|item| item.price), Some(0));
            assert_ne!(items(category).len(), 0);
        }
        assert_eq!(catalog().len(), 34);
        assert_eq!(
            find(CosmeticCategory::PlayerColor, "cyan").map(|item| item.price),
            Some(100)
        );
    }
}
