import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { trackPaywallView } from '../analytics';
import { BUILD_INFO } from '../config/buildInfo';
import { getRemoteFlags } from '../config/flags';
import { saleBadge } from '../config/sale';
import { themed, useColors } from '../const/colors';
import type { PlanKind } from '../iap/catalog';
import { iapManager, useStoreProducts } from '../iap/iapManager';
import { usePurchaseStore } from '../state/purchaseStore';
import { GlassButton } from './GlassButton';
import { PriceRecovery } from './PriceRecovery';

/** Short Pro lines; "No ads" is appended because Evade shows ads. */
const PAYWALL_FEATURES = [
  'Diamond rewards every run',
  'Shapes, colors and trails',
  'Saved high scores',
  'Cloud sync when signed in',
] as const;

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
  const isPro = usePurchaseStore((s) => s.isPro);
  const [busy, setBusy] = useState(false);
  useStoreProducts();
  useTrackPaywall(source, isPro);
  return (
    <Modal visible={!!source && !isPro} transparent animationType="fade" onRequestClose={close}>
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

function useTrackPaywall(source: string | null, isPro: boolean) {
  const variant = getRemoteFlags().paywall_variant;
  useStoreProducts((s) => s.revision);
  const ready = iapManager.isAvailable();
  useEffect(() => {
    if (source && ready && !isPro) trackPaywallView(source, variant);
  }, [source, variant, ready, isPro]);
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
  const flags = getRemoteFlags();
  const defaultPlan: Extract<PlanKind, 'yearly' | 'monthly'> =
    flags.paywall_default_plan === 'monthly' ? 'monthly' : 'yearly';
  const [selected, setSelected] = useState<Extract<PlanKind, 'yearly' | 'monthly'>>(defaultPlan);
  useStoreProducts((s) => s.revision);
  const hasSubs = iapManager.hasSubscriptionPrices();
  const hasRemove = !!iapManager.getRemoveAdsPrice();

  useEffect(() => {
    setSelected(defaultPlan);
  }, [defaultPlan]);

  if (!hasSubs && !hasRemove) {
    return <PriceRecovery />;
  }

  return (
    <>
      <PlanSwitcher
        selected={selected}
        onSelect={setSelected}
        stacked={flags.paywall_variant === 'b'}
      />
      <FeatureList />
      <MoreOptions close={close} busy={busy} setBusy={setBusy} />
      <ContinueButton selected={selected} close={close} busy={busy} setBusy={setBusy} />
    </>
  );
}

function PlanSwitcher({
  selected,
  onSelect,
  stacked,
}: {
  selected: Extract<PlanKind, 'yearly' | 'monthly'>;
  onSelect: (kind: Extract<PlanKind, 'yearly' | 'monthly'>) => void;
  stacked: boolean;
}) {
  const { fontScale } = useWindowDimensions();
  const styles = useStyles();
  const wrap = stacked || fontScale >= 1.3;
  return (
    <View style={[styles.plans, wrap && styles.plansStacked]}>
      <PlanCard kind="yearly" selected={selected === 'yearly'} onSelect={onSelect} />
      <PlanCard kind="monthly" selected={selected === 'monthly'} onSelect={onSelect} />
    </View>
  );
}

function PlanCard({
  kind,
  selected,
  onSelect,
}: {
  kind: Extract<PlanKind, 'yearly' | 'monthly'>;
  selected: boolean;
  onSelect: (kind: Extract<PlanKind, 'yearly' | 'monthly'>) => void;
}) {
  const { t } = useTranslation();
  const styles = useStyles();
  const flags = getRemoteFlags();
  const price = iapManager.getPlanPrice(kind);
  const period = kind === 'yearly' ? t('paywall.perYear') : t('paywall.perMonth');
  const badge = saleBadge(flags, kind, new Date());
  const label = kind === 'yearly' ? t('paywall.yearly') : t('paywall.monthly');
  const testID = kind === 'yearly' ? 'plan.yearly' : 'plan.monthly';
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label}. ${price ?? t('store.loading')} ${period}`}
      onPress={() => onSelect(kind)}
      style={[styles.planCard, selected && styles.planCardSelected]}
    >
      <Text maxFontSizeMultiplier={2} style={styles.planName}>
        {label}
      </Text>
      {badge ? (
        <Text testID={kind === 'yearly' ? 'paywall.sale' : undefined} style={styles.badge}>
          {badge}
        </Text>
      ) : null}
      <Text maxFontSizeMultiplier={2} style={styles.planPrice}>
        {price ? `${price} / ${period}` : t('paywall.unavailable')}
      </Text>
    </Pressable>
  );
}

function FeatureList() {
  const { t } = useTranslation();
  const styles = useStyles();
  const colors = useColors();
  const lines = [...PAYWALL_FEATURES, t('paywall.noAds')];
  return (
    <View style={styles.features}>
      {lines.map((line) => (
        <View key={line} style={styles.fact} accessible accessibilityLabel={line}>
          <Ionicons
            name="checkmark"
            size={20}
            color={colors.accent}
            style={styles.check}
            allowFontScaling={false}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
          <Text maxFontSizeMultiplier={2} style={styles.factText}>
            {line}
          </Text>
        </View>
      ))}
    </View>
  );
}

function MoreOptions({
  close,
  busy,
  setBusy,
}: {
  close: () => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}) {
  const { t } = useTranslation();
  const styles = useStyles();
  const adsRemoved = usePurchaseStore((s) => s.adsRemoved);
  const price = iapManager.getRemoveAdsPrice();
  const [open, setOpen] = useState(false);
  const flags = getRemoteFlags();
  const badge = saleBadge(flags, 'removeads', new Date());

  if (adsRemoved || !price) return null;

  if (!open) {
    return (
      <GlassButton
        testID="paywall.more"
        title={t('paywall.moreOptions')}
        variant="secondary"
        onPress={() => setOpen(true)}
      />
    );
  }

  return (
    <Pressable
      testID="paywall.removeAds"
      accessibilityRole="button"
      accessibilityLabel={`${t('paywall.removeAds')}. ${price}. ${t('paywall.oneTime')}`}
      disabled={busy}
      onPress={() =>
        void runPurchase(
          () => iapManager.purchaseRemoveAds(),
          busy,
          setBusy,
          close,
          () => Alert.alert(t('paywall.notCompleted'), t('paywall.tryAgain')),
        )
      }
      style={styles.removeAdsCard}
    >
      <Text maxFontSizeMultiplier={2} style={styles.planName}>
        {t('paywall.removeAds')}
      </Text>
      {badge ? (
        <Text testID="paywall.sale" style={styles.badge}>
          {badge}
        </Text>
      ) : null}
      <Text maxFontSizeMultiplier={2} style={styles.planPrice}>
        {`${price} · ${t('paywall.oneTime')}`}
      </Text>
      <Text maxFontSizeMultiplier={2} style={styles.removeAdsNote}>
        {t('paywall.removeAdsNote')}
      </Text>
    </Pressable>
  );
}

function ContinueButton({
  selected,
  close,
  busy,
  setBusy,
}: {
  selected: Extract<PlanKind, 'yearly' | 'monthly'>;
  close: () => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}) {
  const { t } = useTranslation();
  const price = iapManager.getPlanPrice(selected);
  let title = t('paywall.continue');
  if (price && selected === 'yearly') title = t('paywall.subscribeYearly', { price });
  else if (price) title = t('paywall.subscribeMonthly', { price });
  return (
    <GlassButton
      testID="paywall.buy"
      accessibilityLabel={title}
      title={title}
      disabled={busy || !price}
      onPress={() => {
        if (!price) return;
        void runPurchase(
          () => iapManager.purchasePlan(selected),
          busy,
          setBusy,
          close,
          () => Alert.alert(t('paywall.notCompleted'), t('paywall.tryAgain')),
        );
      }}
    />
  );
}

async function runPurchase(
  buy: () => Promise<boolean | null>,
  busy: boolean,
  setBusy: (busy: boolean) => void,
  close: () => void,
  failed: () => void,
) {
  if (busy) return;
  setBusy(true);
  try {
    const ok = await buy();
    if (ok) close();
    else if (ok === false) failed();
  } finally {
    setBusy(false);
  }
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
    <Text maxFontSizeMultiplier={2} style={styles.legal}>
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

const useSheetStyles = themed((colors) => ({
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
  scroll: { flexGrow: 0 },
  content: { gap: 16 },
  title: { flexShrink: 1, color: colors.accent, fontSize: 20, fontWeight: '600' },
  legal: { color: colors.textMuted, fontSize: 11, lineHeight: 16 },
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

const useOfferStyles = themed((colors) => ({
  plans: { flexDirection: 'row', gap: 16 },
  plansStacked: { flexDirection: 'column' },
  planCard: {
    flex: 1,
    minHeight: 74,
    minWidth: 44,
    padding: 12,
    gap: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gridLines,
    backgroundColor: colors.backgroundPanel,
  },
  planCardSelected: {
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.backgroundPanel,
  },
  planName: { color: colors.textPrimary, fontSize: 17, fontWeight: '600' },
  planPrice: { color: colors.accent, fontSize: 14, fontWeight: '600' },
  badge: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  features: { gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: { width: 24 },
  factText: { color: colors.textPrimary, flex: 1, fontSize: 14 },
  removeAdsCard: {
    minHeight: 44,
    padding: 14,
    gap: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gridLines,
    backgroundColor: colors.backgroundPanel,
  },
  removeAdsNote: { color: colors.textMuted, fontSize: 12 },
}));

function useStyles() {
  return { ...useSheetStyles(), ...useOfferStyles() };
}
