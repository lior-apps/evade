import type { EnemyShape } from '../game/types';

// Shared event payloads for every analytics provider.

export type AdType = 'interstitial' | 'rewarded';
export type AdPlacement = 'game_over' | 'continue' | 'shards' | 'preload';
export type ShardReason = 'earned' | 'spent' | 'purchased';
export type BoosterType = 'shield' | 'multiplier' | 'plus';

export interface AppOpenedParams {
  source: 'cold' | 'warm';
  app_version: string;
}

export interface SessionEndedParams {
  duration_seconds: number;
}

export interface GameStartedParams {
  cosmetics: string; // JSON string of equipped items
}

export interface GameEndedParams {
  score: number;
  duration_ms: number;
  enemies_dodged: number;
  close_dodges: number;
  boosters_collected: number;
  debuffs_collected: number;
  death_cause: 'collision' | 'finger_lift';
  death_shape: EnemyShape | 'none';
  death_tier: 'slow' | 'medium' | 'fast' | 'none';
  continues_used: number;
  high_score: boolean;
}

export interface ContinueUsedParams {
  method: 'rewarded_ad';
  score_at_continue: number;
}

export interface BoosterCollectedParams {
  booster_type: BoosterType;
}

export interface AdShownParams {
  ad_type: AdType;
  placement: AdPlacement;
}

export interface AdCompletedParams {
  ad_type: AdType;
  placement: AdPlacement;
  reward_granted: boolean;
}

export interface AdFailedParams {
  ad_type: AdType;
  placement: AdPlacement;
  error: string;
}

export interface IapInitiatedParams {
  product_id: string;
  price: string;
}

export interface IapCompletedParams {
  product_id: string;
  price?: string;
  shards_granted?: number;
}

export interface IapFailedParams {
  product_id: string;
  error: string;
}

export interface ShardsChangedParams {
  previous: number;
  new: number;
  reason: ShardReason;
}

export interface ShopCategoryViewedParams {
  category: string;
}

export interface ItemPreviewedParams {
  item_id: string;
  category: string;
  price: number;
}

export interface ItemPurchasedParams {
  item_id: string;
  category: string;
  price: number;
}

export interface SettingChangedParams {
  setting: string;
  old_value: string;
  new_value: string;
}
