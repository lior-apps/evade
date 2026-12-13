import { type SyncRecord, syncMerge } from '@lior-apps/app-kit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create, type StoreApi } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ledgerTotals, record, transaction } from '../account/ledger';
import { readRecord, storedRecord } from '../account/records';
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
import { warn } from '../utils/diagnostics';

interface EquippedCosmetics {
  playerColor: PlayerColorId;
  playerShape: PlayerShape;
  playerTrail: PlayerTrail;
  playerGlow: PlayerGlow;
  enemyTheme: EnemyTheme;
  backgroundTheme: BackgroundTheme;
}
interface PurchaseGrant {
  id: string;
  shards: number;
}
interface CommerceData {
  records: SyncRecord[];
  balance: number;
  totalEarned: number;
  totalSpent: number;
  lastRewardedAdDate: string | null;
  rewardedAdsToday: number;
  owned: Record<CosmeticCategory, string[]>;
  equipped: EquippedCosmetics;
  processedGrants: string[];
}
interface CommerceState extends CommerceData {
  ready: boolean;
  mergeRecords: (remote: SyncRecord[]) => void;
  addShards: (amount: number, source: 'score' | 'ad') => void;
  buyCosmetic: (category: CosmeticCategory, id: string) => boolean;
  equipItem: (category: CosmeticCategory, id: string) => void;
  isOwned: (category: CosmeticCategory, id: string) => boolean;
  canWatchRewardedAd: () => boolean;
  recordRewardedAd: () => void;
  applyPurchaseGrant: (grant: PurchaseGrant) => Promise<number>;
}
const KEY = 'evade-commerce';
const CATEGORIES: CosmeticCategory[] = [
  'playerColor',
  'playerShape',
  'playerTrail',
  'playerGlow',
  'enemyTheme',
  'backgroundTheme',
];
const initial = (): CommerceData => ({
  records: [],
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
});
let writes: Promise<void> = Promise.resolve();
let hydrationError: unknown;
const storage = createJSONStorage<CommerceData>(
  () => ({
    async getItem(key) {
      return AsyncStorage.getItem(key);
    },
    setItem(key, value) {
      // One ordered whole-snapshot write keeps balance, receipts and unlocks together.
      writes = writes.catch(reportPersistenceError).then(() => AsyncStorage.setItem(key, value));
      return writes.catch(reportPersistenceError);
    },
    removeItem: () =>
      Promise.reject(new Error('Commerce data cannot be cleared by progress reset')),
  }),
  {
    reviver: (key, value) =>
      key === 'records' && Array.isArray(value) ? value.map(readRecord) : value,
    replacer: (key, value) =>
      key === 'records' && Array.isArray(value) ? value.map(storedRecord) : value,
  },
);
export const flushCommerce = () => writes;
const validAmount = (amount: number) => Number.isSafeInteger(amount) && amount > 0;
export const useCommerceStore = create<CommerceState>()(
  persist(
    (set, get) => ({
      ...initial(),
      ready: false,
      mergeRecords(remote) {
        set((state) => {
          const records = syncMerge(state.records, remote).merged;
          return { records, ...ledgerTotals(records), ...restoreCosmetics(records) };
        });
      },
      addShards(amount, source) {
        if (!validAmount(amount)) return;
        if (!get().ready) {
          void waitForCommerce()
            .then(() => get().addShards(amount, source))
            .catch(reportPersistenceError);
          return;
        }
        const previous = get().balance;
        set((state) => ({
          ...withTransaction(state, transaction(`tx:${uniqueId()}`, amount, source)),
        }));
        trackShardsChanged({ previous, new: get().balance, reason: 'earned' });
      },
      ...cosmeticActions(set, get),
      equipItem(category, id) {
        if (get().ready && get().isOwned(category, id))
          set((state) => ({
            equipped: { ...state.equipped, [category]: id },
            records: syncMerge(state.records, [
              record(`equipped:${category}`, id, nextTimestamp(state.records)),
            ]).merged,
          }));
      },
      isOwned: (category, id) => get().owned[category]?.includes(id) ?? false,
      ...rewardedActions(set, get),
      ...grantActions(set, get),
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
  const state = useCommerceStore.getState();
  useCommerceStore.setState({ ...restoreCosmetics(state.records), ready: true });
  await flushCommerce();
});
void hydration.catch(reportPersistenceError);
export async function waitForCommerce(): Promise<void> {
  await hydration;
}

function rewardedActions(
  set: StoreApi<CommerceState>['setState'],
  get: StoreApi<CommerceState>['getState'],
) {
  return {
    canWatchRewardedAd: () =>
      get().ready &&
      (get().lastRewardedAdDate !== new Date().toDateString() || get().rewardedAdsToday < 3),
    recordRewardedAd() {
      if (!get().canWatchRewardedAd()) return;
      const previous = get().balance;
      const today = new Date().toDateString();
      set((state) => ({
        ...withTransaction(state, transaction(`tx:${uniqueId()}`, 10, 'ad')),
        lastRewardedAdDate: today,
        rewardedAdsToday: state.lastRewardedAdDate === today ? state.rewardedAdsToday + 1 : 1,
      }));
      trackShardsChanged({ previous, new: get().balance, reason: 'earned' });
    },
  };
}

function grantActions(
  set: StoreApi<CommerceState>['setState'],
  get: StoreApi<CommerceState>['getState'],
): Pick<CommerceState, 'applyPurchaseGrant'> {
  return {
    async applyPurchaseGrant(grant) {
      await waitForCommerce();
      if (
        typeof grant.id !== 'string' ||
        !grant.id ||
        grant.id.length > 256 ||
        !validAmount(grant.shards)
      )
        throw new Error('Invalid purchase grant');
      const duplicate = get().processedGrants.includes(grant.id);
      const previous = get().balance;
      const credit = duplicate ? 0 : grant.shards;
      set((state) => {
        const additions = duplicate
          ? []
          : [transaction(`tx:purchase:${grant.id}`, grant.shards, 'purchase', grant.id)];
        const records = syncMerge(state.records, additions).merged;
        return {
          records,
          ...ledgerTotals(records),
        };
      });
      await flushCommerce();
      if (credit > 0) trackShardsChanged({ previous, new: previous + credit, reason: 'purchased' });
      return credit;
    },
  };
}

function reportPersistenceError(error: unknown): void {
  warn('Progress storage failed', error);
}

function uniqueId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}
function nextTimestamp(records: SyncRecord[]) {
  return records.reduce((time, r) => Math.max(time, r.updated_at_ms + 1), Date.now());
}
function withTransaction(state: CommerceData, entry: SyncRecord) {
  const records = [...state.records, entry];
  return {
    records,
    ...ledgerTotals(records),
  };
}
function restoreCosmetics(records: SyncRecord[]) {
  const defaults = initial();
  const owned = { ...defaults.owned };
  const equipped = { ...defaults.equipped };
  for (const category of CATEGORIES) {
    owned[category] = [
      ...new Set([
        ...owned[category],
        ...getCosmeticItems(category)
          .filter((item) =>
            records.some((r) => r.id === `owned:${category}:${item.id}` && !r.deleted),
          )
          .map((item) => item.id),
      ]),
    ];
    const entry = records.find((r) => r.id === `equipped:${category}` && !r.deleted);
    const value: unknown = entry ? JSON.parse(entry.payload) : undefined;
    if (typeof value === 'string' && owned[category].includes(value))
      Object.assign(equipped, { [category]: value });
  }
  return { owned, equipped };
}

function cosmeticActions(
  set: StoreApi<CommerceState>['setState'],
  get: StoreApi<CommerceState>['getState'],
): Pick<CommerceState, 'buyCosmetic'> {
  return {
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
        records: [
          ...state.records,
          transaction(`tx:${uniqueId()}`, -item.price, 'spend'),
          record(`owned:${category}:${id}`, true, nextTimestamp(state.records)),
          record(`equipped:${category}`, id, nextTimestamp(state.records)),
        ],
        owned: { ...state.owned, [category]: [...state.owned[category], id] },
        equipped: { ...state.equipped, [category]: id },
      }));
      trackShardsChanged({ previous, new: get().balance, reason: 'spent' });
      return true;
    },
  };
}
