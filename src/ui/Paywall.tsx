import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Alert, Linking, Modal, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { trackPaywallView } from '../analytics';
import { getRemoteFlags } from '../config/flags';
import { saleBadge } from '../config/sale';
import { themed, useColors } from '../const/colors';
import { iapManager, useStoreProducts } from '../iap/iapManager';
import { usePurchaseStore } from '../state/purchaseStore';
import { GlassButton } from './GlassButton';
import { HelpButton } from './HelpButton';
import { PriceRecovery } from './PriceRecovery';

const REMOVE_ADS_HELP =
  Platform.OS === 'ios'
    ? 'A one-time purchase removes ads. Use Restore Purchases if you reinstall Evade.'
    : 'A one-time purchase removes ads. Sign in from Settings to keep progress across devices.';

export const usePaywall = create<{
  source: string | null;
  open: (source: string) => void;
  close: () => void;
}>((set) => ({
  source: null,
  open: (source) => {
    if (source === 'settings' || iapManager.isAvailable()) set({ source });
  },
  close: () => set({ source: null }),
}));
export function Paywall() {
  const styles = useStyles();
  const colors = useColors();

  useStoreProducts();
  const { source, close } = usePaywall();
  const owned = usePurchaseStore((s) => s.adsRemoved);
  const [busy, setBusy] = useState(false);
  const flags = getRemoteFlags();
  const variant = flags.paywall_variant;
  const badge = saleBadge(flags, 'removeads', new Date());
  const price = iapManager.getRemoveAdsPrice();
  useEffect(() => {
    if (source && price && !owned) trackPaywallView(source, variant);
  }, [source, variant, price, owned]);
  return (
    <Modal visible={!!source && !owned} transparent animationType="fade" onRequestClose={close}>
      <SafeAreaView style={styles.overlay}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <PaywallHeader close={close} />
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            <View style={styles.card}>
              {price && badge && (
                <Text testID="paywall.sale" style={styles.badge}>
                  {badge}
                </Text>
              )}
              {price ? (
                <>
                  <RemoveAdsButton price={price} close={close} busy={busy} setBusy={setBusy} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color={colors.textPrimary}
                      style={{ width: 24 }}
                    />
                    <Text maxFontSizeMultiplier={2} style={{ color: colors.textPrimary, flex: 1 }}>
                      {variant === 'b' ? 'No recurring charges' : 'One-time purchase'}
                    </Text>
                    <HelpButton
                      topic="Remove ads"
                      text={REMOVE_ADS_HELP}
                      testID="paywall.help.ads"
                    />
                  </View>
                </>
              ) : (
                <PriceRecovery />
              )}
            </View>
            <GlassButton
              testID="paywall.restore"
              title="Restore Purchases"
              variant="secondary"
              disabled={busy}
              onPress={() => {
                if (busy) return;
                setBusy(true);
                void iapManager
                  .restorePurchases()
                  .then((message) => Alert.alert('Restore Purchases', message))
                  .finally(() => setBusy(false));
              }}
            />
            <PolicyLinks />
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
function PaywallHeader({ close }: { close: () => void }) {
  const styles = useStyles();

  return (
    <View style={styles.header}>
      <Text
        testID="paywall.title"
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.25}
        style={styles.title}
      >
        Remove Ads
      </Text>
      <GlassButton testID="paywall.close" title="Close" variant="secondary" onPress={close} />
    </View>
  );
}

const useStyles = themed((colors) => ({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.scrim,
    padding: 16,
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '100%',
    gap: 16,
    padding: 16,
    backgroundColor: colors.backgroundDeep,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  card: { backgroundColor: colors.backgroundPanel, borderRadius: 12, padding: 12, gap: 16 },
  scroll: { flexGrow: 0 },
  content: { gap: 16 },
  title: { flexShrink: 1, color: colors.accent, fontSize: 20, fontWeight: '600' },
  badge: { color: colors.accent, fontSize: 14, lineHeight: 20 },
}));

function RemoveAdsButton({
  price,
  close,
  busy,
  setBusy,
}: {
  price: string;
  close: () => void;
  busy: boolean;
  setBusy: (b: boolean) => void;
}) {
  return (
    <GlassButton
      testID="paywall.purchase"
      title={`Remove Ads · ${price}`}
      disabled={busy}
      onPress={() => {
        if (busy) return;
        setBusy(true);
        void iapManager
          .purchaseRemoveAds()
          .then((ok) => {
            if (ok) close();
            else if (ok === false) Alert.alert('Purchase not completed', 'Try again.');
          })
          .finally(() => setBusy(false));
      }}
    />
  );
}

function PolicyLinks() {
  return (
    <>
      <GlassButton
        testID="paywall.privacy"
        title="Privacy"
        variant="secondary"
        onPress={() => void Linking.openURL('https://liorp.dev/privacy/#evade')}
      />
      <GlassButton
        testID="paywall.terms"
        title="Terms"
        variant="secondary"
        onPress={() => void Linking.openURL('https://liorp.dev/terms/')}
      />
    </>
  );
}
