import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  trackItemPreviewed,
  trackItemPurchased,
  trackShopCategoryViewed,
  trackShopOpened,
} from '../analytics';
import { COLORS } from '../const/colors';
import { type CosmeticCategory, type CosmeticItem, getCosmeticItems } from '../cosmetics/constants';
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

export const ShopScreen: React.FC<ShopScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<CosmeticCategory>('playerColor');
  const { balance, buyCosmetic } = useShardStore();
  const { isOwned, equipItem, equipped } = useCosmeticStore();

  useEffect(() => {
    trackShopOpened();
  }, []);

  const items = getCosmeticItems(selectedCategory);

  const handlePurchase = (item: CosmeticItem) => {
    if (item.price === 0) return; // Free items don't need purchase

    trackItemPreviewed({
      item_id: item.id,
      category: item.category,
      price: item.price,
    });

    if (balance < item.price) {
      Alert.alert(
        t('shop.insufficientShards', 'Not Enough Shards'),
        t('shop.needMoreShards', 'You need {{amount}} more shards.', {
          amount: item.price - balance,
        }),
      );
      return;
    }

    Alert.alert(
      t('shop.confirmPurchase', 'Confirm Purchase'),
      t('shop.purchaseMessage', 'Buy {{name}} for {{price}} shards?', {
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

  const handleEquip = (item: CosmeticItem) => {
    equipItem(item.category, item.id);
  };

  const isItemEquipped = (item: CosmeticItem): boolean => {
    return equipped[item.category] === item.id;
  };

  const renderItem = (item: CosmeticItem) => {
    const owned = isOwned(item.category, item.id);
    const itemEquipped = isItemEquipped(item);
    const isLocked = !owned && item.price > 0;

    return (
      <Pressable
        key={item.id}
        style={[
          styles.itemCard,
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
            <View style={styles.placeholderPreview}>
              <Text style={styles.placeholderText}>{item.name[0]}</Text>
            </View>
          )}
        </View>

        {/* Info */}
        <Text style={styles.itemName}>{item.name}</Text>

        {/* Status */}
        {itemEquipped ? (
          <View style={styles.equippedBadge}>
            <Text style={styles.equippedText}>{t('shop.equipped', 'Equipped')}</Text>
          </View>
        ) : owned ? (
          <Text style={styles.ownedText}>{t('shop.owned', 'Owned')}</Text>
        ) : item.price === 0 ? (
          <Text style={styles.freeText}>{t('shop.free', 'Free')}</Text>
        ) : (
          <View style={styles.priceContainer}>
            <Text style={styles.priceText}>{item.price}</Text>
            <Text style={styles.shardIcon}>💎</Text>
          </View>
        )}
      </Pressable>
    );
  };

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
                accessibilityRole="tab"
                accessibilityState={{ selected: selectedCategory === cat.key }}
                style={[styles.tab, selectedCategory === cat.key && styles.tabActive]}
                onPress={() => {
                  setSelectedCategory(cat.key);
                  trackShopCategoryViewed({ category: cat.key });
                }}
              >
                <Text
                  style={[styles.tabText, selectedCategory === cat.key && styles.tabTextActive]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Items Grid */}
        <ScrollView style={styles.itemsContainer} contentContainerStyle={styles.itemsGrid}>
          {items.map(renderItem)}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundDeep,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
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
  shardIcon: {
    fontSize: 16,
  },
  tabsWrapper: {
    backgroundColor: '#151516',
    marginHorizontal: 16,
    borderRadius: 0,
    paddingVertical: 8,
  },
  tabsContainer: {
    maxHeight: 50,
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
  tabActive: {
    backgroundColor: COLORS.neonCyan,
  },
  tabText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  tabTextActive: {
    color: COLORS.backgroundDeep,
    fontWeight: 'bold',
  },
  itemsContainer: {
    flex: 1,
    marginTop: 16,
  },
  itemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  itemCard: {
    width: '30%',
    aspectRatio: 0.85,
    backgroundColor: '#151516',
    borderRadius: 0,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemCardEquipped: {
    borderWidth: 2,
    borderColor: COLORS.neonCyan,
  },
  itemCardOwned: {
    borderWidth: 1,
    borderColor: '#343431',
  },
  itemCardLocked: {
    opacity: 0.7,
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
  placeholderPreview: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#343431',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
  },
  itemName: {
    color: COLORS.textPrimary,
    fontSize: 12,
    textAlign: 'center',
  },
  equippedBadge: {
    paddingVertical: 2,
  },
  equippedText: {
    color: COLORS.neonCyan,
    fontSize: 10,
    fontWeight: 'bold',
  },
  ownedText: {
    color: COLORS.neonPurple,
    fontSize: 10,
  },
  freeText: {
    color: COLORS.textMuted,
    fontSize: 10,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  priceText: {
    color: COLORS.chromeGold,
    fontSize: 12,
    fontWeight: 'bold',
  },
});
