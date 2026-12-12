import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  trackItemEquipped,
  trackItemPreviewed,
  trackItemPurchased,
  trackShopCategoryViewed,
} from '../analytics';
import { themed } from '../const/colors';
import { type CosmeticCategory, type CosmeticItem, getCosmeticItems } from '../cosmetics/constants';
import { Player } from '../entity/Player';
import { GAME } from '../game/constants';
import { flushCommerce } from '../state/commerceStore';
import { useCosmeticStore } from '../state/cosmeticStore';
import { useShardStore } from '../state/shardStore';
import { ChromeText, GlassButton, ShardBalance, SynthwaveBackground } from '../ui';

type RootStackParamList = {
  MainMenu: undefined;
  Play: undefined;
  Settings: undefined;
  Shop: undefined;
};

interface ShopScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Shop'>;
}

const CATEGORIES: { key: CosmeticCategory; label: string }[] = [
  { key: 'playerColor', label: 'Colors' },
  { key: 'playerShape', label: 'Shapes' },
  { key: 'playerTrail', label: 'Trails' },
  { key: 'playerGlow', label: 'Glow' },
  { key: 'enemyTheme', label: 'Enemies' },
  { key: 'backgroundTheme', label: 'Background' },
];

function useShopScreen({ navigation }: ShopScreenProps) {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<CosmeticCategory>('playerColor');
  const { balance, buyCosmetic } = useShardStore();
  const { isOwned, equipItem, equipped } = useCosmeticStore();
  useEffect(() => {
    trackShopCategoryViewed({ category: 'playerColor' });
  }, []);
  const items = getCosmeticItems(selectedCategory);
  const handlePurchase = createCosmeticPurchase(balance, t, buyCosmetic);
  const handleEquip = (item: CosmeticItem) => {
    equipItem(item.category, item.id);
    trackItemEquipped({ item_id: item.id, category: item.category });
  };
  const isItemEquipped = (item: CosmeticItem): boolean => {
    return equipped[item.category] === item.id;
  };
  const { width, fontScale } = useWindowDimensions();
  const renderItem = useShopItemRenderer(
    isOwned,
    isItemEquipped,
    handleEquip,
    handlePurchase,
    t,
    Math.min(width, 1040) / fontScale,
  );
  return { t, navigation, selectedCategory, setSelectedCategory, items, renderItem };
}

export const ShopScreen: React.FC<ShopScreenProps> = (props) => {
  const styles = useStyles();

  const context = useShopScreen(props);
  const { t, navigation, selectedCategory, setSelectedCategory, items, renderItem } = context;

  return (
    <View style={styles.container}>
      <SynthwaveBackground showStars showSun showHalos sunPosition={0.5} halosVariant="centered" />
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <GlassButton
            title="←"
            accessibilityLabel={t('common.back')}
            onPress={() => navigation.goBack()}
            variant="secondary"
            style={styles.backButton}
          />
          <ChromeText size={24}>{t('shop.title', 'Shop')}</ChromeText>
          <ShardBalance />
        </View>

        {/* Category Tabs */}
        <ShopTabsWrapper
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
        />

        {/* Items Grid */}
        <ScrollView style={styles.itemsContainer} contentContainerStyle={styles.itemsGrid}>
          {items.map(renderItem)}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const layout = StyleSheet.create({
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: 1040,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    overflow: 'visible',
  },
  backButton: {
    minWidth: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tabsContainer: {
    flexGrow: 0,
  },
  tabsContent: {
    paddingHorizontal: 8,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 16,
    minHeight: 44,
    paddingVertical: 12,
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  itemsContainer: {
    flex: 1,
    marginTop: 16,
  },
  itemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 16,
  },
  itemCardLocked: {
    opacity: 0.95,
  },
  previewContainer: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorPreview: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  equippedBadge: {
    paddingVertical: 2,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
const useStyles = themed((colors) => ({
  ...layout,
  container: { flex: 1, backgroundColor: colors.backgroundDeep },
  shardIcon: {
    width: 8,
    height: 8,
    marginLeft: 4,
    backgroundColor: colors.accent,
    transform: [{ rotate: '45deg' }],
  },
  tabsWrapper: {
    backgroundColor: colors.backgroundPanel,
    marginHorizontal: 16,
    borderRadius: 0,
    paddingVertical: 8,
  },
  tabActive: { backgroundColor: colors.textPrimary },
  tabText: { color: colors.textMuted, fontSize: 14 },
  tabTextActive: { color: colors.backgroundDeep, fontWeight: 'bold' },
  itemCard: {
    minHeight: 180,
    gap: 16,
    backgroundColor: colors.backgroundPanel,
    borderRadius: 0,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemCardEquipped: { borderWidth: 2, borderColor: colors.textPrimary },
  itemCardOwned: { borderWidth: 1, borderColor: colors.gridLines },
  itemName: { color: colors.textPrimary, fontSize: 12, textAlign: 'center' },
  equippedText: { color: colors.textPrimary, fontSize: 10, fontWeight: 'bold' },
  ownedText: { color: colors.textPrimary, fontSize: 10 },
  freeText: { color: colors.textMuted, fontSize: 10 },
  priceText: { color: colors.accent, fontSize: 12, fontWeight: 'bold' },
}));

function createCosmeticPurchase(
  balance: number,
  t: ReturnType<typeof useTranslation>['t'],
  buyCosmetic: (category: CosmeticCategory, id: string) => boolean,
) {
  return (item: CosmeticItem) => {
    if (item.price === 0) return; // Free items don't need purchase

    trackItemPreviewed({
      item_id: item.id,
      category: item.category,
      price: item.price,
    });

    if (balance < item.price) {
      Alert.alert(
        t('shop.insufficientShards', 'Not Enough Diamonds'),
        t('shop.needMoreShards', 'You need {{amount}} more diamonds.', {
          amount: item.price - balance,
        }),
      );
      return;
    }

    Alert.alert(
      t('shop.confirmPurchase', 'Confirm Purchase'),
      t('shop.purchaseMessage', 'Buy {{name}} for {{price}} diamonds?', {
        name: item.name,
        price: item.price,
      }),
      [
        { text: t('common.cancel', 'Cancel'), style: 'cancel' },
        {
          text: t('shop.buy', 'Buy'),
          onPress: async () => {
            if (buyCosmetic(item.category, item.id)) {
              try {
                await flushCommerce();
              } catch {
                Alert.alert('Save failed', 'Your progress could not be saved. Please try again.');
                return;
              }
              trackItemEquipped({ item_id: item.id, category: item.category });
              trackItemPurchased({
                item_id: item.id,
                category: item.category,
                price: item.price,
              });
            }
          },
        },
      ],
    );
  };
}

function useShopItemRenderer(
  isOwned: (category: CosmeticCategory, id: string) => boolean,
  isItemEquipped: (item: CosmeticItem) => boolean,
  handleEquip: (item: CosmeticItem) => void,
  handlePurchase: (item: CosmeticItem) => void,
  t: ReturnType<typeof useTranslation>['t'],
  availableWidth: number,
) {
  const styles = useStyles();

  const cardWidth = shopCardWidth(availableWidth);
  return (item: CosmeticItem) => {
    const owned = isOwned(item.category, item.id);
    const itemEquipped = isItemEquipped(item);
    const isLocked = !owned && item.price > 0;

    return (
      <Pressable
        key={item.category + item.id}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${owned ? t('shop.owned') : `${item.price} diamonds`}`}
        focusable
        style={[
          styles.itemCard,
          { width: cardWidth },
          itemEquipped && styles.itemCardEquipped,
          owned && !itemEquipped && styles.itemCardOwned,
          isLocked && styles.itemCardLocked,
        ]}
        onPress={() => (owned ? handleEquip(item) : handlePurchase(item))}
      >
        {/* Preview */}
        <View style={styles.previewContainer}>
          {item.preview ? (
            <View style={[styles.colorPreview, { backgroundColor: item.preview }]} />
          ) : (
            <PlayerPreview item={item} />
          )}
        </View>

        {/* Info */}
        <Text style={styles.itemName}>{item.name}</Text>

        {/* Status */}
        {(() => {
          if (itemEquipped) {
            return (
              <View style={styles.equippedBadge}>
                <Text style={styles.equippedText}>{t('shop.equipped', 'Equipped')}</Text>
              </View>
            );
          }
          if (owned) {
            return <Text style={styles.ownedText}>{t('shop.owned', 'Owned')}</Text>;
          }
          if (item.price === 0) {
            return <Text style={styles.freeText}>{t('shop.free', 'Free')}</Text>;
          }
          return (
            <View style={styles.priceContainer}>
              <Text style={styles.priceText}>{item.price}</Text>
              <View style={styles.shardIcon} />
            </View>
          );
        })()}
      </Pressable>
    );
  };
}

function ShopTabsWrapper({
  selectedCategory,
  setSelectedCategory,
}: Pick<ReturnType<typeof useShopScreen>, 'selectedCategory' | 'setSelectedCategory'>) {
  const styles = useStyles();

  return (
    <View style={styles.tabsWrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsContainer}
        contentContainerStyle={styles.tabsContent}
      >
        {CATEGORIES.map((cat) => (
          <Pressable
            key={cat.key}
            testID={`shop.${cat.key}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: selectedCategory === cat.key }}
            style={[styles.tab, selectedCategory === cat.key && styles.tabActive]}
            onPress={() => {
              setSelectedCategory(cat.key);
              trackShopCategoryViewed({ category: cat.key });
            }}
          >
            <Text style={[styles.tabText, selectedCategory === cat.key && styles.tabTextActive]}>
              {cat.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function PlayerPreview({ item }: { item: CosmeticItem }) {
  const equipped = useCosmeticStore((state) => state.equipped);
  const look = { ...equipped, [item.category]: item.id };
  const center = useSharedValue<number>(GAME.PLAYER_RADIUS);
  const trail = look.playerTrail !== 'none';
  return (
    <View
      pointerEvents="none"
      style={{
        width: GAME.PLAYER_RADIUS * 2,
        height: GAME.PLAYER_RADIUS * 2,
        transform: [
          { translateX: trail ? 14 : 0 },
          { translateY: trail ? -6 : 0 },
          { scale: trail ? 0.4 : 0.48 },
        ],
      }}
    >
      <Player
        preview
        x={center}
        y={center}
        shape={look.playerShape}
        colorId={look.playerColor}
        trail={look.playerTrail}
        glow={look.playerGlow}
      />
    </View>
  );
}

function shopCardWidth(width: number) {
  if (width >= 900) return '18%';
  if (width >= 360) return '30%';
  if (width >= 230) return '45%';
  return '100%';
}
