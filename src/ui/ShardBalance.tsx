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
import { trackDiamondSheetOpened } from '../analytics';
import { themed } from '../const/colors';
import { SHARD_PACKS } from '../iap/constants';
import { iapManager, useStoreProducts } from '../iap/iapManager';
import { useShardStore } from '../state/shardStore';
import { GlassButton } from './GlassButton';
import { HelpButton } from './HelpButton';
import { PriceRecovery } from './PriceRecovery';

function useDiamondSheet() {
  useStoreProducts();
  const { balance, canWatchRewardedAd, recordRewardedAd } = useShardStore();
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);

  const [busy, setBusy] = useState(false);
  const [adReady, setAdReady] = useState(false);
  const pendingAd = useRef<(() => void) | null>(null);
  const afterDismiss = () => {
    const start = pendingAd.current;
    pendingAd.current = null;
    start?.();
  };
  useStoreAvailability(visible, setAdReady);
  const buy = createDiamondCheckout(busy, setBusy);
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
  return {
    balance,
    setVisible,
    visible,
    afterDismiss,
    insets,
    checkoutEnabled: iapManager.canPurchaseShards(),
    buy,

    busy,
    watchAd,
    dailyLimit: !canWatchRewardedAd(),
    adReady,
  };
}
function createDiamondCheckout(busy: boolean, setBusy: (busy: boolean) => void) {
  return async (productId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      if ((await iapManager.purchaseShards(productId)) === false)
        Alert.alert(
          'Purchase unavailable',
          'The purchase was not completed. Pending store purchases will retry when the app opens.',
        );
    } finally {
      setBusy(false);
    }
  };
}

function useStoreAvailability(
  visible: boolean,

  setAdReady: (value: boolean) => void,
) {
  useEffect(() => {
    if (!visible) return;

    const refresh = () => setAdReady(adManager.isRewardedReady());
    refresh();
    const timer = setInterval(refresh, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [visible, setAdReady]);
}

export function ShardBalance() {
  const styles = useStyles();

  const diamondSheet = useDiamondSheet();
  return (
    <>
      <Pressable
        testID="diamonds.open"
        accessibilityRole="button"
        accessibilityLabel={`Diamonds: ${diamondSheet.balance}. Get more diamonds`}
        accessibilityHint="Opens diamond purchases and rewarded ads"
        onPress={() => {
          trackDiamondSheetOpened();
          diamondSheet.setVisible(true);
        }}
        style={styles.balance}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={2}
          style={styles.balanceText}
        >
          {diamondSheet.balance} +
        </Text>
      </Pressable>
      <Modal
        visible={diamondSheet.visible}
        transparent
        animationType="none"
        onDismiss={diamondSheet.afterDismiss}
        onRequestClose={() => diamondSheet.setVisible(false)}
      >
        <View style={styles.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityLabel="Dismiss diamonds sheet"
            accessibilityRole="button"
            onPress={() => diamondSheet.setVisible(false)}
          />
          <View
            accessibilityViewIsModal
            accessibilityLabel="Get diamonds"
            style={[styles.sheet, { paddingBottom: Math.max(16, diamondSheet.insets.bottom) }]}
          >
            <View style={styles.header}>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.6}
                accessibilityRole="header"
                style={styles.title}
              >
                Diamonds
              </Text>
              <GlassButton
                title="Close"
                accessibilityLabel="Close diamonds"
                variant="secondary"
                onPress={() => diamondSheet.setVisible(false)}
              />
            </View>
            <DiamondOffers {...diamondSheet} />
          </View>
        </View>
      </Modal>
    </>
  );
}
const useStyles = themed((colors) => ({
  balance: { maxWidth: '40%', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  balanceText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim },
  sheet: {
    backgroundColor: colors.backgroundDeep,
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    gap: 16,
    alignSelf: 'center',
    padding: 16,
    borderTopWidth: 2,
    borderColor: colors.accent,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.textPrimary, fontFamily: 'HazardDisplay', fontSize: 32, flexShrink: 1 },
  currentBalance: { color: colors.accent, fontFamily: 'HazardDisplay', fontSize: 56 },
  rows: { gap: 16 },
  row: { borderWidth: 1, borderColor: colors.gridLines, minHeight: 48 },
  notice: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
}));

function DiamondOffers({
  balance,
  checkoutEnabled,
  buy,
  busy,
  watchAd,
  dailyLimit,
  adReady,
}: Pick<
  ReturnType<typeof useDiamondSheet>,
  'balance' | 'checkoutEnabled' | 'buy' | 'busy' | 'watchAd' | 'dailyLimit' | 'adReady'
>) {
  const styles = useStyles();

  return (
    <ScrollView contentContainerStyle={styles.rows}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.25}
        style={styles.currentBalance}
      >
        {balance}
      </Text>
      {!checkoutEnabled && <PriceRecovery />}
      {SHARD_PACKS.filter(
        (pack) => checkoutEnabled && iapManager.canPurchaseShards(pack.productId),
      ).map((pack) => {
        const price = iapManager.getProductPrice(pack.productId);
        return (
          <GlassButton
            key={pack.productId}
            title={`${pack.shards} diamonds${price ? ` · ${price}` : ''}`}
            accessibilityLabel={`Buy ${pack.shards} diamonds${price ? ` for ${price}` : ''}`}
            onPress={() => void buy(pack.productId)}
            disabled={busy || !iapManager.canPurchaseShards(pack.productId)}
            variant="secondary"
            style={styles.row}
          />
        );
      })}
      {adReady && !dailyLimit && (
        <GlassButton title="Watch ad · +10" onPress={watchAd} disabled={busy} style={styles.row} />
      )}
      {dailyLimit && <Text style={styles.notice}>Daily ad limit reached.</Text>}
      {checkoutEnabled && (
        <HelpButton
          topic="Diamonds"
          text={
            Platform.OS === 'ios'
              ? 'Your diamond balance is saved on this device. Spend diamonds in the Shop to unlock cosmetics.'
              : "Sign in from Settings to sync diamonds across devices. Keep this device's data when signed out."
          }
          testID="diamonds.help.purchases"
        />
      )}
    </ScrollView>
  );
}
