//! Evade's settings for the shared app-kit: product ids, the `app_evade` Remote Config defaults, the diamond
//! packs, the `ff_accounts` switch and the sale badge. Remove Ads only: there are no Pro products.

use std::collections::HashMap;

use app_kit::flags::{Flags, PaywallVariant};
use app_kit::products::{ProductIds, ProductKind};
use app_kit::sale::BadgeStyle;
use serde::{Deserialize, Serialize};

/// Remove Ads, the only non-consumable. The same id on the App Store and Google Play.
pub const REMOVE_ADS_PRODUCT_ID: &str = "com.liorpolak.evade.removeads";
pub const DIAMONDS_100_PRODUCT_ID: &str = "com.liorpolak.evade.diamonds100";
pub const DIAMONDS_500_PRODUCT_ID: &str = "com.liorpolak.evade.diamonds500";
pub const DIAMONDS_1500_PRODUCT_ID: &str = "com.liorpolak.evade.diamonds1500";

pub const REMOVE_ADS_PACKAGE_ID: &str = "remove_ads";
pub const DIAMONDS_100_PACKAGE_ID: &str = "shards_100";
pub const DIAMONDS_500_PACKAGE_ID: &str = "shards_500";
pub const DIAMONDS_1500_PACKAGE_ID: &str = "shards_1500";

/// One consumable diamond pack as RevenueCat sells it by package.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, uniffi::Record)]
pub struct ShardPack {
    pub product_id: String,
    pub package_id: String,
    pub shards: u32,
}

impl ShardPack {
    #[must_use]
    pub fn catalog() -> Vec<Self> {
        [
            (DIAMONDS_100_PRODUCT_ID, DIAMONDS_100_PACKAGE_ID, 100_u32),
            (DIAMONDS_500_PRODUCT_ID, DIAMONDS_500_PACKAGE_ID, 500),
            (DIAMONDS_1500_PRODUCT_ID, DIAMONDS_1500_PACKAGE_ID, 1500),
        ]
        .into_iter()
        .map(|(product_id, package_id, shards)| Self {
            product_id: product_id.to_owned(),
            package_id: package_id.to_owned(),
            shards,
        })
        .collect()
    }

    #[must_use]
    pub fn for_product_id(product_id: &str) -> Option<Self> {
        Self::catalog()
            .into_iter()
            .find(|pack| pack.product_id == product_id)
    }

    #[must_use]
    pub fn for_package_id(package_id: &str) -> Option<Self> {
        Self::catalog()
            .into_iter()
            .find(|pack| pack.package_id == package_id)
    }
}

/// The shared kit's four product kinds, with only Remove Ads wired for Evade.
#[must_use]
pub fn product_ids() -> ProductIds {
    ProductIds {
        yearly: String::new(),
        monthly: String::new(),
        lifetime: String::new(),
        remove_ads: REMOVE_ADS_PRODUCT_ID.to_owned(),
    }
}

/// `remoteconfig.template.json` with the `app_evade` conditional values.
#[must_use]
pub fn default_flags() -> Flags {
    Flags {
        ads_banner_enabled: true,
        ads_interstitial_enabled: true,
        ads_rewarded_enabled: true,
        interstitial_after_tasks: 3,
        interstitial_min_interval_s: 90,
        interstitial_min_session: 2,
        interstitial_daily_cap: 8,
        paywall_variant: PaywallVariant::A,
        paywall_default_plan: ProductKind::Yearly,
        paywall_auto_after_tasks: 0,
        paywall_auto_second_after_tasks: 0,
        rating_prompt_after_tasks: 5,
    }
}

/// `ff_accounts` is on unless Remote Config or a launch override says exactly `false`.
#[must_use]
#[expect(
    clippy::implicit_hasher,
    reason = "callers pass the concrete map from UniFFI / RC"
)]
pub fn ff_accounts(raw: &HashMap<String, String>) -> bool {
    raw.get("ff_accounts").is_none_or(|value| value != "false")
}

/// The `sale_*` fields, clamped the same way the app has always clamped them.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, uniffi::Record)]
pub struct SaleFields {
    pub label: String,
    /// Whole percent, 0...99.
    pub percent: u32,
    /// `YYYY-MM-DD`, empty when no campaign.
    pub ends: String,
    /// `removeads` or `yearly`.
    pub product: String,
}

impl Default for SaleFields {
    fn default() -> Self {
        Self {
            label: String::new(),
            percent: 0,
            ends: String::new(),
            product: "yearly".to_owned(),
        }
    }
}

#[must_use]
#[expect(
    clippy::implicit_hasher,
    reason = "callers pass the concrete map from UniFFI / RC"
)]
pub fn sale_fields(raw: &HashMap<String, String>) -> SaleFields {
    let label = raw
        .get("sale_label")
        .map(|value| value.trim().chars().take(80).collect::<String>())
        .unwrap_or_default();
    let percent = raw
        .get("sale_percent")
        .and_then(|value| value.parse::<f64>().ok())
        .filter(|value| value.is_finite())
        .map_or(0, clamp_sale_percent);
    let ends = raw.get("sale_ends").cloned().unwrap_or_default();
    let product = raw.get("sale_product").map_or("yearly", String::as_str);
    SaleFields {
        label,
        percent,
        ends,
        product: if product == "removeads" {
            "removeads"
        } else {
            "yearly"
        }
        .to_owned(),
    }
}

fn clamp_sale_percent(value: f64) -> u32 {
    let floored = value.floor().clamp(0.0, 99.0);
    // 0..=99 fits `u32`; `as` is the only way to go from a clamped float.
    #[expect(
        clippy::as_conversions,
        clippy::cast_possible_truncation,
        clippy::cast_sign_loss,
        reason = "floor then clamp to 0..=99 fits u32"
    )]
    {
        floored as u32
    }
}

/// Evade's badge uses the inclusive end-date wording (same as today's JS `saleBadge`).
#[must_use]
pub fn sale_badge(sale: &SaleFields, product: &str, today: &str) -> Option<String> {
    let raw = HashMap::from([
        ("sale_label".to_owned(), sale.label.clone()),
        ("sale_percent".to_owned(), sale.percent.to_string()),
        ("sale_ends".to_owned(), sale.ends.clone()),
        ("sale_product".to_owned(), sale.product.clone()),
    ]);
    app_kit::sale::badge(&raw, product, today, BadgeStyle::EndDate { label_limit: 80 })
}

#[cfg(test)]
mod products_flags {
    use super::*;
    use app_kit::flags::FlagKey;
    use app_kit::products::ProductKind;

    #[test]
    #[expect(
        clippy::cognitive_complexity,
        reason = "catalog + Remove Ads no-shard asserts in one fixture"
    )]
    fn remove_ads_and_shard_packs_match_today() {
        let ids = product_ids();
        assert_eq!(ids.remove_ads, REMOVE_ADS_PRODUCT_ID);
        assert_eq!(ids.yearly, "");
        assert_eq!(ids.monthly, "");
        assert_eq!(ids.lifetime, "");
        assert_eq!(ids.id(ProductKind::RemoveAds), REMOVE_ADS_PRODUCT_ID);
        assert_eq!(ProductKind::RemoveAds.package_id(), REMOVE_ADS_PACKAGE_ID);

        let packs = ShardPack::catalog();
        assert_eq!(packs.len(), 3);
        let expected = [
            (DIAMONDS_100_PRODUCT_ID, DIAMONDS_100_PACKAGE_ID, 100_u32),
            (DIAMONDS_500_PRODUCT_ID, DIAMONDS_500_PACKAGE_ID, 500),
            (DIAMONDS_1500_PRODUCT_ID, DIAMONDS_1500_PACKAGE_ID, 1500),
        ];
        for (pack, (product_id, package_id, shards)) in packs.iter().zip(expected) {
            assert_eq!(pack.product_id, product_id);
            assert_eq!(pack.package_id, package_id);
            assert_eq!(pack.shards, shards);
        }
        assert_eq!(
            ShardPack::for_package_id("shards_500").map(|p| p.shards),
            Some(500)
        );
        assert!(ShardPack::for_product_id("unknown").is_none());
        assert!(
            ShardPack::for_product_id(REMOVE_ADS_PRODUCT_ID).is_none(),
            "Remove Ads must never credit diamonds"
        );
        assert!(packs.iter().all(|pack| pack.shards > 0));
        assert!(!packs.iter().any(|pack| pack.product_id == REMOVE_ADS_PRODUCT_ID));
    }

    #[test]
    fn default_flags_match_app_evade_remote_config() {
        let flags = default_flags();
        assert!(flags.ads_banner_enabled);
        assert!(flags.ads_interstitial_enabled);
        assert!(flags.ads_rewarded_enabled);
        assert_eq!(flags.interstitial_after_tasks, 3);
        assert_eq!(flags.interstitial_min_interval_s, 90);
        assert_eq!(flags.interstitial_min_session, 2);
        assert_eq!(flags.interstitial_daily_cap, 8);
        assert_eq!(flags.paywall_variant, PaywallVariant::A);
        assert_eq!(flags.paywall_default_plan, ProductKind::Yearly);
        assert_eq!(flags.paywall_auto_after_tasks, 0);
        assert_eq!(flags.paywall_auto_second_after_tasks, 0);
        assert_eq!(flags.rating_prompt_after_tasks, 5);

        let remote = flags.to_remote_defaults();
        assert_eq!(
            remote
                .get(FlagKey::InterstitialDailyCap.name())
                .map(String::as_str),
            Some("8")
        );
        assert_eq!(
            remote
                .get(FlagKey::PaywallAutoSecondAfterTasks.name())
                .map(String::as_str),
            Some("0")
        );
    }

    #[test]
    fn untrusted_flag_values_are_clamped_or_defaulted() {
        let defaults = default_flags();
        let resolved = Flags::resolve(
            &HashMap::from([
                ("ads_interstitial_daily_cap".to_owned(), "99".to_owned()),
                ("ads_interstitial_min_interval_s".to_owned(), "-1".to_owned()),
                ("ads_interstitial_after_tasks".to_owned(), "0".to_owned()),
                ("rating_prompt_after_tasks".to_owned(), "NaN".to_owned()),
                ("ads_rewarded_enabled".to_owned(), "false".to_owned()),
                ("ads_banner_enabled".to_owned(), "nope".to_owned()),
                ("paywall_variant".to_owned(), "c".to_owned()),
                ("paywall_default_plan".to_owned(), "weekly".to_owned()),
            ]),
            &defaults,
        );
        assert_eq!(resolved.interstitial_daily_cap, 8);
        assert_eq!(resolved.interstitial_min_interval_s, 60);
        assert_eq!(resolved.interstitial_after_tasks, 0);
        assert_eq!(resolved.rating_prompt_after_tasks, 5);
        assert!(!resolved.ads_rewarded_enabled);
        assert!(resolved.ads_banner_enabled);
        assert_eq!(resolved.paywall_variant, PaywallVariant::A);
        assert_eq!(resolved.paywall_default_plan, ProductKind::Yearly);
    }

    #[test]
    fn ff_accounts_defaults_on_unless_exactly_false() {
        assert!(ff_accounts(&HashMap::new()));
        assert!(ff_accounts(&HashMap::from([(
            "ff_accounts".to_owned(),
            "true".to_owned()
        )])));
        assert!(!ff_accounts(&HashMap::from([(
            "ff_accounts".to_owned(),
            "false".to_owned()
        )])));
        assert!(ff_accounts(&HashMap::from([(
            "ff_accounts".to_owned(),
            "FALSE".to_owned()
        )])));
    }

    #[test]
    fn sale_fields_clamp_and_badge_matches_js() {
        let sale = sale_fields(&HashMap::from([
            ("sale_label".to_owned(), "  Winter sale  ".to_owned()),
            ("sale_percent".to_owned(), "33.9".to_owned()),
            ("sale_ends".to_owned(), "2027-01-31".to_owned()),
            ("sale_product".to_owned(), "removeads".to_owned()),
        ]));
        assert_eq!(sale.label, "Winter sale");
        assert_eq!(sale.percent, 33);
        assert_eq!(sale.product, "removeads");
        assert_eq!(
            sale_badge(&sale, "removeads", "2026-12-11").as_deref(),
            Some("Winter sale: 33% off until January 31")
        );
        assert_eq!(
            sale_badge(&sale, "removeads", "2027-01-31").as_deref(),
            Some("Winter sale: 33% off until January 31")
        );
        assert!(sale_badge(&sale, "removeads", "2027-02-01").is_none());
        assert!(sale_badge(&sale, "yearly", "2027-01-01").is_none());

        let blank = sale_fields(&HashMap::from([
            ("sale_label".to_owned(), " ".to_owned()),
            ("sale_percent".to_owned(), "33".to_owned()),
            ("sale_ends".to_owned(), "2027-01-31".to_owned()),
            ("sale_product".to_owned(), "removeads".to_owned()),
        ]));
        assert!(sale_badge(&blank, "removeads", "2027-01-01").is_none());

        for ends in ["", "bad", "2027-02-30", "2027-01-31extra"] {
            let bad = SaleFields {
                ends: ends.to_owned(),
                ..sale.clone()
            };
            assert!(sale_badge(&bad, "removeads", "2027-01-01").is_none());
        }
        for percent in [0_u32, 100] {
            let bad = SaleFields {
                percent,
                ..sale.clone()
            };
            assert!(sale_badge(&bad, "removeads", "2027-01-01").is_none());
        }
    }
}
