import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { trackShardsChanged } from '../analytics';
import type {
  BackgroundTheme,
  EnemyTheme,
  PlayerColorId,
  PlayerGlow,
  PlayerShape,
  PlayerTrail,
} from '../cosmetics/constants';
import { type CosmeticCategory, getCosmeticItems } from '../cosmetics/constants';

interface EquippedCosmetics {
  playerColor: PlayerColorId;
  playerShape: PlayerShape;
  playerTrail: PlayerTrail;
  playerGlow: PlayerGlow;
  enemyTheme: EnemyTheme;
  backgroundTheme: BackgroundTheme;
}
export interface PurchaseGrant {
  id: string;
  shards: number;
  delivered: boolean;
}
export interface Wallet {
  id: string;
  token: string;
}
interface CommerceData {
  balance: number;
  totalEarned: number;
  totalSpent: number;
  lastRewardedAdDate: string | null;
  rewardedAdsToday: number;
  owned: Record<CosmeticCategory, string[]>;
  equipped: EquippedCosmetics;
  processedGrants: string[];
  wallet: Wallet | null;
}
interface CommerceState extends CommerceData {
  ready: boolean;
  addShards: (amount: number, source: 'score' | 'ad') => void;
  buyCosmetic: (category: CosmeticCategory, id: string) => boolean;
  equipItem: (category: CosmeticCategory, id: string) => void;
  isOwned: (category: CosmeticCategory, id: string) => boolean;
  canWatchRewardedAd: () => boolean;
  recordRewardedAd: () => void;
  applyPurchaseGrant: (grant: PurchaseGrant) => Promise<void>;
  saveWallet: (wallet: Wallet) => Promise<void>;
}
const KEY = 'evade-commerce';
const legacyCategories = {
  playerColor: 'ownedColors',
  playerShape: 'ownedShapes',
  playerTrail: 'ownedTrails',
  playerGlow: 'ownedGlows',
  enemyTheme: 'ownedEnemyThemes',
  backgroundTheme: 'ownedBackgroundThemes',
} as const;
const initial = (): CommerceData => ({
  balance: 0,
  totalEarned: 0,
  totalSpent: 0,
  lastRewardedAdDate: null,
  rewardedAdsToday: 0,
  owned: {
    playerColor: ['green'],
    playerShape: ['circle'],
    playerTrail: ['none'],
    playerGlow: ['none'],
    enemyTheme: ['classic'],
    backgroundTheme: ['dark'],
  },
  equipped: {
    playerColor: 'green',
    playerShape: 'circle',
    playerTrail: 'none',
    playerGlow: 'none',
    enemyTheme: 'classic',
    backgroundTheme: 'dark',
  },
  processedGrants: [],
  wallet: null,
});
let writes: Promise<void> = Promise.resolve();
let hydrationError: unknown;
const parseLegacy = (raw: string | null) => (raw ? JSON.parse(raw).state : {});
const storage = createJSONStorage<CommerceData>(() => ({
  async getItem(key) {
    const current = await AsyncStorage.getItem(key);
    if (current) return current;
    const [shards, cosmetics] = await Promise.all(
      ['evade-shards', 'evade-cosmetics'].map(async (old) =>
        parseLegacy(await AsyncStorage.getItem(old)),
      ),
    );
    const defaults = initial();
    const owned = { ...defaults.owned };
    for (const category of Object.keys(legacyCategories) as CosmeticCategory[]) {
      const previous = cosmetics?.[legacyCategories[category]];
      if (Array.isArray(previous))
        owned[category] = [
          ...new Set([
            ...owned[category],
            ...previous.filter((id: unknown) => typeof id === 'string'),
          ]),
        ];
    }
    return JSON.stringify({
      state: {
        ...defaults,
        ...shards,
        owned,
        equipped: { ...defaults.equipped, ...cosmetics?.equipped },
      },
      version: 0,
    });
  },
  setItem(key, value) {
    // One ordered whole-snapshot write keeps balance, receipts and unlocks together.
    writes = writes.catch(() => {}).then(() => AsyncStorage.setItem(key, value));
    return writes.catch(() => {});
  },
  removeItem: () => Promise.reject(new Error('Commerce data cannot be cleared by progress reset')),
}));
export const flushCommerce = () => writes;
const validAmount = (amount: number) => Number.isSafeInteger(amount) && amount > 0;
export const useCommerceStore = create<CommerceState>()(
  persist(
    (set, get) => ({
      ...initial(),
      ready: false,
      addShards(amount, source) {
        if (!validAmount(amount)) return;
        if (!get().ready) {
          void waitForCommerce()
            .then(() => get().addShards(amount, source))
            .catch(() => {});
          return;
        }
        const previous = get().balance;
        set((state) => ({
          balance: state.balance + amount,
          totalEarned: state.totalEarned + amount,
        }));
        trackShardsChanged({ previous, new: get().balance, reason: 'earned' });
      },
      buyCosmetic(category, id) {
        const item = getCosmeticItems(category).find((candidate) => candidate.id === id);
        if (
          !get().ready ||
          !item ||
          item.price <= 0 ||
          get().isOwned(category, id) ||
          get().balance < item.price
        )
          return false;
        const previous = get().balance;
        set((state) => ({
          balance: state.balance - item.price,
          totalSpent: state.totalSpent + item.price,
          owned: { ...state.owned, [category]: [...state.owned[category], id] },
          equipped: { ...state.equipped, [category]: id },
        }));
        trackShardsChanged({ previous, new: get().balance, reason: 'spent' });
        return true;
      },
      equipItem(category, id) {
        if (get().ready && get().isOwned(category, id))
          set((state) => ({ equipped: { ...state.equipped, [category]: id } }));
      },
      isOwned: (category, id) => get().owned[category]?.includes(id) ?? false,
      canWatchRewardedAd: () =>
        get().ready &&
        (get().lastRewardedAdDate !== new Date().toDateString() || get().rewardedAdsToday < 3),
      recordRewardedAd() {
        if (!get().canWatchRewardedAd()) return;
        const today = new Date().toDateString();
        set((state) => ({
          balance: state.balance + 10,
          totalEarned: state.totalEarned + 10,
          lastRewardedAdDate: today,
          rewardedAdsToday: state.lastRewardedAdDate === today ? state.rewardedAdsToday + 1 : 1,
        }));
      },
      async applyPurchaseGrant(grant) {
        await waitForCommerce();
        if (
          typeof grant.id !== 'string' ||
          !grant.id ||
          grant.id.length > 256 ||
          !validAmount(grant.shards) ||
          typeof grant.delivered !== 'boolean'
        )
          throw new Error('Invalid purchase grant');
        const duplicate = get().processedGrants.includes(grant.id);
        const credit = !duplicate && !grant.delivered ? grant.shards : 0;
        set((state) => ({
          balance: state.balance + credit,
          totalEarned: state.totalEarned + credit,
          processedGrants: duplicate ? state.processedGrants : [...state.processedGrants, grant.id],
        }));
        await flushCommerce();
      },
      async saveWallet(wallet) {
        await waitForCommerce();
        set({ wallet });
        await flushCommerce();
      },
    }),
    {
      name: KEY,
      storage,
      skipHydration: true,
      partialize: ({ ready: _ready, ...state }) => state,
      onRehydrateStorage: () => (_state, error) => {
        hydrationError = error;
      },
    },
  ),
);
const hydration = Promise.resolve(useCommerceStore.persist.rehydrate()).then(async () => {
  if (hydrationError || !useCommerceStore.persist.hasHydrated())
    throw new Error('Saved commerce data could not be loaded');
  useCommerceStore.setState({ ready: true });
  await flushCommerce();
});
void hydration.catch(() => {});
export async function waitForCommerce(): Promise<void> {
  await hydration;
}
