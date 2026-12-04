import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  InteractionManager,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { adManager } from '../ads/adManager';
import { COLORS } from '../const/colors';
import { SHARD_PACKS } from '../iap/constants';
import { iapManager } from '../iap/iapManager';
import { useShardStore } from '../state/shardStore';
import { GlassButton } from './GlassButton';

export function ShardBalance() {
  const { balance, canWatchRewardedAd, recordRewardedAd } = useShardStore();
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [storeLoaded, setStoreLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [adReady, setAdReady] = useState(false);
  const pendingAd = useRef<(() => void) | null>(null);
  const afterDismiss = () => {
    const start = pendingAd.current;
    pendingAd.current = null;
    start?.();
  };

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void iapManager.initialize().then(() => {
      if (active) setStoreLoaded(true);
    });
    const refresh = () => setAdReady(adManager.isRewardedReady());
    refresh();
    const timer = setInterval(refresh, 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [visible]);

  const buy = async (productId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await iapManager.purchaseShards(productId)))
        Alert.alert(
          'Purchase unavailable',
          'The purchase was not completed. Pending store purchases will retry when the app opens.',
        );
    } finally {
      setBusy(false);
    }
  };
  const watchAd = () => {
    if (busy || !canWatchRewardedAd() || !adManager.isRewardedReady()) return;
    setBusy(true);
    // iOS must finish dismissing its Modal controller before presenting the ad.
    pendingAd.current = () => {
      void adManager
        .showRewarded(() => recordRewardedAd(), 'shards')
        .then((success) => {
          if (!success) Alert.alert('Ad unavailable', 'Please try again later.');
        })
        .finally(() => {
          setBusy(false);
          setVisible(true);
        });
    };
    setVisible(false);
    if (Platform.OS !== 'ios') InteractionManager.runAfterInteractions(afterDismiss);
  };
  const checkoutEnabled = storeLoaded && iapManager.canPurchaseShards();
  const dailyLimit = !canWatchRewardedAd();

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Shards: ${balance}. Get more shards`}
        accessibilityHint="Opens shard purchases and rewarded ads"
        onPress={() => setVisible(true)}
        style={styles.balance}
      >
        <Text style={styles.balanceText}>{balance} SHARDS +</Text>
      </Pressable>
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onDismiss={afterDismiss}
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityLabel="Dismiss shards sheet"
            accessibilityRole="button"
            onPress={() => setVisible(false)}
          />
          <View
            accessibilityViewIsModal
            accessibilityLabel="Get shards"
            style={[styles.sheet, { paddingBottom: Math.max(16, insets.bottom) }]}
          >
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.title}>
                SHARDS
              </Text>
              <GlassButton
                title="Close"
                accessibilityLabel="Close shards"
                variant="secondary"
                onPress={() => setVisible(false)}
              />
            </View>
            <ScrollView contentContainerStyle={styles.rows}>
              <Text style={styles.currentBalance}>{balance}</Text>
              {SHARD_PACKS.map((pack) => {
                const price = iapManager.getProductPrice(pack.productId);
                return (
                  <GlassButton
                    key={pack.productId}
                    title={`${pack.shards} shards${price ? ` · ${price}` : ''}`}
                    accessibilityLabel={`Buy ${pack.shards} shards${price ? ` for ${price}` : ''}`}
                    onPress={() => void buy(pack.productId)}
                    disabled={!storeLoaded || busy || !iapManager.canPurchaseShards(pack.productId)}
                    variant="secondary"
                    style={styles.row}
                  />
                );
              })}
              {!checkoutEnabled && <Text style={styles.notice}>Shard purchases unavailable.</Text>}
              <GlassButton
                title="Watch ad · +10"
                onPress={watchAd}
                disabled={busy || dailyLimit || !adReady}
                style={styles.row}
              />
              {(dailyLimit || !adReady) && (
                <Text style={styles.notice}>
                  {dailyLimit ? 'Daily ad limit reached.' : 'Ad unavailable.'}
                </Text>
              )}
              {checkoutEnabled && (
                <Text style={styles.notice}>
                  Consumable shards stay on this device; they cannot be restored after clearing app
                  data.
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  balance: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  balanceText: { color: COLORS.chromeGold, fontSize: 13, fontWeight: '700' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.65)' },
  sheet: {
    backgroundColor: COLORS.backgroundDeep,
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    alignSelf: 'center',
    padding: 16,
    borderTopWidth: 2,
    borderColor: COLORS.chromeGold,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: COLORS.textPrimary, fontFamily: 'HazardDisplay', fontSize: 32 },
  currentBalance: { color: COLORS.chromeGold, fontFamily: 'HazardDisplay', fontSize: 56 },
  rows: { gap: 8 },
  row: { borderWidth: 1, borderColor: COLORS.gridLines, minHeight: 48 },
  notice: { color: COLORS.textMuted, fontSize: 12, lineHeight: 18 },
});
