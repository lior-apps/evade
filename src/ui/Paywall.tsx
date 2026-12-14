import Ionicons from '@expo/vector-icons/Ionicons';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { trackPaywallView } from '../analytics';
import { BUILD_INFO } from '../config/buildInfo';
import { getRemoteFlags } from '../config/flags';
import { saleBadge } from '../config/sale';
import { themed, useColors } from '../const/colors';
import { iapManager, useStoreProducts } from '../iap/iapManager';
import { usePurchaseStore } from '../state/purchaseStore';
import { GlassButton } from './GlassButton';
import { HelpButton } from './HelpButton';
import { PriceRecovery } from './PriceRecovery';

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
  const { source, close } = usePaywall();
  const owned = usePurchaseStore((s) => s.adsRemoved);
  const [busy, setBusy] = useState(false);
  useStoreProducts();
  useTrackPaywall(source, owned);
  return (
    <Modal visible={!!source && !owned} transparent animationType="fade" onRequestClose={close}>
      <SafeAreaView style={styles.overlay}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <PaywallHeader close={close} />
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            <Offer close={close} busy={busy} setBusy={setBusy} />
            <RestorePurchases busy={busy} setBusy={setBusy} />
            <LegalCopy />
            <PolicyLinks />
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function useTrackPaywall(source: string | null, owned: boolean) {
  const variant = getRemoteFlags().paywall_variant;
  const price = iapManager.getRemoveAdsPrice();
  useEffect(() => {
    if (source && price && !owned) trackPaywallView(source, variant);
  }, [source, variant, price, owned]);
}

function PaywallHeader({ close }: { close: () => void }) {
  const { t } = useTranslation();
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
        {t('paywall.title')}
      </Text>
      <GlassButton
        testID="paywall.close"
        title={t('common.close')}
        variant="secondary"
        onPress={close}
      />
    </View>
  );
}

function Offer({
  close,
  busy,
  setBusy,
}: {
  close: () => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}) {
  const styles = useStyles();
  const flags = getRemoteFlags();
  const price = iapManager.getRemoveAdsPrice();
  const badge = saleBadge(flags, 'removeads', new Date());
  return (
    <View style={styles.card}>
      <Benefits />
      {price && badge ? (
        <Text testID="paywall.sale" style={styles.badge}>
          {badge}
        </Text>
      ) : null}
      {price ? (
        <RemoveAdsButton price={price} close={close} busy={busy} setBusy={setBusy} />
      ) : (
        <PriceRecovery />
      )}
    </View>
  );
}

function Benefits() {
  const { t } = useTranslation();
  const styles = useStyles();
  const help = Platform.OS === 'ios' ? t('paywall.helpIos') : t('paywall.helpAndroid');
  return (
    <View style={styles.benefits}>
      <BenefitRow testID="paywall.benefit.noAds" label={t('paywall.noAds')} />
      <BenefitRow testID="paywall.benefit.oneTime" label={t('paywall.oneTime')} />
      <BenefitRow testID="paywall.benefit.restores" label={t('paywall.restores')}>
        <HelpButton topic={t('paywall.helpTopic')} text={help} testID="paywall.help.ads" />
      </BenefitRow>
    </View>
  );
}

function BenefitRow({
  testID,
  label,
  children,
}: {
  testID: string;
  label: string;
  children?: ReactNode;
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.fact}>
      <Ionicons
        name="checkmark"
        size={20}
        color={colors.textPrimary}
        style={styles.check}
        allowFontScaling={false}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <Text maxFontSizeMultiplier={2} testID={testID} style={styles.factText}>
        {label}
      </Text>
      {children}
    </View>
  );
}

function RemoveAdsButton({
  price,
  close,
  busy,
  setBusy,
}: {
  price: string;
  close: () => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <GlassButton
      testID="paywall.purchase"
      title={t('paywall.buy', { price })}
      disabled={busy}
      onPress={() => {
        if (busy) return;
        setBusy(true);
        void iapManager
          .purchaseRemoveAds()
          .then((ok) => {
            if (ok) close();
            else if (ok === false) Alert.alert(t('paywall.notCompleted'), t('paywall.tryAgain'));
          })
          .finally(() => setBusy(false));
      }}
    />
  );
}

function RestorePurchases({ busy, setBusy }: { busy: boolean; setBusy: (busy: boolean) => void }) {
  const { t } = useTranslation();
  const title = t('settings.restorePurchases');
  return (
    <GlassButton
      testID="paywall.restore"
      title={title}
      variant="secondary"
      disabled={busy}
      onPress={() => {
        if (busy) return;
        setBusy(true);
        void iapManager
          .restorePurchases()
          .then((message) => Alert.alert(title, message))
          .finally(() => setBusy(false));
      }}
    />
  );
}

function LegalCopy() {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <Text testID="paywall.legal" maxFontSizeMultiplier={2} style={styles.legal}>
      {t('paywall.legal')}
    </Text>
  );
}

function PolicyLinks() {
  const { t } = useTranslation();
  return (
    <View>
      <PolicyLink
        testID="paywall.privacy"
        label={t('common.privacyPolicy')}
        url={BUILD_INFO.privacyUrl}
      />
      <PolicyLink testID="paywall.terms" label={t('common.termsOfUse')} url={BUILD_INFO.termsUrl} />
    </View>
  );
}

function PolicyLink({ testID, label, url }: { testID: string; label: string; url: string }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => void Linking.openURL(url)}
      style={styles.policy}
    >
      <Text
        maxFontSizeMultiplier={2}
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={styles.policyText}
      >
        {label}
      </Text>
      <Ionicons
        name="arrow-up-right-box-outline"
        size={18}
        color={colors.accent}
        allowFontScaling={false}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
    </Pressable>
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
  title: { flexShrink: 1, color: colors.accent, fontFamily: 'HazardDisplay', fontSize: 20 },
  badge: { color: colors.accent, fontSize: 14, lineHeight: 20 },
  benefits: { gap: 12 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: { width: 24 },
  factText: { color: colors.textPrimary, flex: 1 },
  legal: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  policy: {
    minHeight: 44,
    minWidth: 44,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  policyText: { color: colors.accent, fontSize: 16, flexShrink: 1 },
}));
