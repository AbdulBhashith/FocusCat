import { Check, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccessoryPreview } from '@/components/cat/AccessoryLayer';
import { GardenDecorSvg } from '@/components/garden/GardenDecor';
import { FishIcon } from '@/components/ui/Icons';
import { SoftCard } from '@/components/ui/SoftCard';
import { BadgePill, FishPill } from '@/components/ui/StatusPills';
import { TactileButton } from '@/components/ui/TactileButton';
import { SHOP_CATALOG } from '@/domain/catalog';
import type { AccessoryId, ShopCategory, ShopItem } from '@/domain/types';
import { useFocusCat } from '@/store/FocusCatContext';
import { colors, fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

type FilterKey = 'all' | ShopCategory;

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'accessory', label: 'Accessories' },
  { key: 'toy', label: 'Toys' },
  { key: 'decor', label: 'Garden' },
];

export default function ShopScreen() {
  const {
    state,
    activeCat,
    purchaseItem,
    customizeCat,
    toggleGardenItem,
  } = useFocusCat();

  const [filter, setFilter] = useState<FilterKey>('all');
  const [toast, setToast] = useState<string | null>(null);

  const items = useMemo(
    () => (filter === 'all' ? SHOP_CATALOG : SHOP_CATALOG.filter((i) => i.category === filter)),
    [filter],
  );

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2400);
  };

  const handleBuy = (item: ShopItem) => {
    const res = purchaseItem(item.id);
    if (!res.ok) {
      haptics.warning();
      if (res.error) flash(res.error);
      return;
    }
    haptics.success();
    if (item.category === 'accessory') {
      customizeCat(activeCat.id, { accessoryId: item.id as AccessoryId });
      flash(`Bought & equipped ${item.name} on ${activeCat.nickname}!`);
    } else {
      flash(`Placed ${item.name} in your Cat Garden!`);
    }
  };

  const handleSecondaryAction = (item: ShopItem) => {
    if (item.category === 'accessory') {
      const equipped = activeCat.accessoryId === item.id;
      haptics.select();
      customizeCat(activeCat.id, {
        accessoryId: equipped ? null : (item.id as AccessoryId),
      });
      flash(
        equipped
          ? `Took off ${item.name}.`
          : `${activeCat.nickname} is wearing ${item.name}!`,
      );
    } else {
      const placed = state.placedGardenItems.includes(item.id);
      haptics.select();
      toggleGardenItem(item.id);
      flash(
        placed ? `Stored ${item.name} safely.` : `Placed ${item.name} in the Garden!`,
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Fish Shop</Text>
            <Text style={styles.subtitle}>Spend focus fish on cozy treats & decor</Text>
          </View>
          <FishPill count={state.fish} />
        </View>

        {/* Banner */}
        {toast ? (
          <View style={styles.toast}>
            <Sparkles size={15} color={colors.sageDark} />
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : (
          <SoftCard
            tint={colors.skySoft}
            borderColor="#CBE3F7"
            lipColor="#A9CDEC"
            lipHeight={3}
            contentStyle={styles.bannerContent}
          >
            <FishIcon size={30} color={colors.sky} accent="#D4ECFD" />
            <View style={styles.bannerTextWrap}>
              <Text style={styles.bannerTitle}>Earn more fish by focusing</Text>
              <Text style={styles.bannerSub}>
                1 focus minute = ~1 fish, plus streak bonuses every day!
              </Text>
            </View>
          </SoftCard>
        )}

        {/* Filter Chips */}
        <View style={styles.filterRow}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => {
                  haptics.select();
                  setFilter(f.key);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterLabel, active && styles.filterLabelActive]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Item List */}
        <View style={styles.list}>
          {items.map((item) => {
            const owned = state.ownedItems.includes(item.id);
            const affordable = state.fish >= item.price;
            const isEquipped = item.category === 'accessory' && activeCat.accessoryId === item.id;
            const isPlaced = item.category !== 'accessory' && state.placedGardenItems.includes(item.id);

            return (
              <SoftCard
                key={item.id}
                tint={colors.creamCard}
                borderColor={owned ? '#CFE6D2' : colors.border}
                lipColor={owned ? '#B1D6B6' : colors.lipNeutral}
                lipHeight={4}
                contentStyle={styles.itemCard}
              >
                <View style={[styles.previewBox, { backgroundColor: item.accentBg }]}>
                  {item.category === 'accessory' ? (
                    <AccessoryPreview accessoryId={item.id as AccessoryId} size={58} />
                  ) : (
                    <GardenDecorSvg itemId={item.id} size={62} />
                  )}
                </View>

                <View style={styles.itemInfo}>
                  <View style={styles.itemTopRow}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <BadgePill
                      label={item.category.toUpperCase()}
                      bg={item.accentBg}
                      ink={item.accentInk}
                    />
                  </View>
                  <Text style={styles.itemDesc}>{item.description}</Text>

                  <View style={styles.actionRow}>
                    {owned ? (
                      <>
                        <View style={styles.ownedPill}>
                          <Check size={13} color={colors.sageDark} strokeWidth={3} />
                          <Text style={styles.ownedText}>Owned</Text>
                        </View>
                        <TactileButton
                          label={
                            item.category === 'accessory'
                              ? isEquipped
                                ? 'Equipped'
                                : 'Equip'
                              : isPlaced
                                ? 'In Garden'
                                : 'Place'
                          }
                          size="sm"
                          variant={isEquipped || isPlaced ? 'sage' : 'cream'}
                          onPress={() => handleSecondaryAction(item)}
                        />
                      </>
                    ) : (
                      <>
                        <View style={styles.priceRow}>
                          <FishIcon size={17} color={colors.sky} accent="#CCE8FA" />
                          <Text style={styles.priceText}>{item.price}</Text>
                        </View>
                        <TactileButton
                          label={affordable ? 'Buy' : `Need ${item.price - state.fish}`}
                          size="sm"
                          variant={affordable ? 'sky' : 'cream'}
                          disabled={!affordable}
                          onPress={() => handleBuy(item)}
                        />
                      </>
                    )}
                  </View>
                </View>
              </SoftCard>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontFamily: fonts.black,
    fontSize: 26,
    color: colors.ink,
    lineHeight: 30,
  },
  subtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.inkMuted,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  bannerTextWrap: {
    flex: 1,
    gap: 1,
  },
  bannerTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
    color: colors.skyDark,
  },
  bannerSub: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.inkSoft,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.sageSoft,
    borderWidth: 1.5,
    borderColor: '#C4E4C9',
    borderRadius: radii.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  toastText: {
    flex: 1,
    fontFamily: fonts.extraBold,
    fontSize: 13,
    color: colors.sageDark,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  filterChip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    backgroundColor: colors.creamCard,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.skySoft,
    borderColor: colors.sky,
  },
  filterLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    color: colors.inkMuted,
  },
  filterLabelActive: {
    color: colors.skyDark,
  },
  list: {
    gap: 12,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  previewBox: {
    width: 78,
    height: 78,
    borderRadius: radii.md + 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  itemName: {
    fontFamily: fonts.black,
    fontSize: 16,
    color: colors.ink,
    flexShrink: 1,
  },
  itemDesc: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.inkSoft,
    lineHeight: 16,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  priceText: {
    fontFamily: fonts.black,
    fontSize: 16,
    color: colors.skyDark,
    fontVariant: ['tabular-nums'],
  },
  ownedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.sageSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  ownedText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    color: colors.sageDark,
  },
});
