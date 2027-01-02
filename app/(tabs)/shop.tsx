import { Check, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccessoryPreview } from '@/components/cat/AccessoryLayer';
import { GardenDecorSvg } from '@/components/garden/GardenDecor';
import { FoodSvg } from '@/components/ui/FoodIcons';
import { FishIcon } from '@/components/ui/Icons';
import { SoftCard } from '@/components/ui/SoftCard';
import { BadgePill, FishPill } from '@/components/ui/StatusPills';
import { TactileButton } from '@/components/ui/TactileButton';
import { SHOP_CATALOG } from '@/domain/catalog';
import type { AccessoryId, FoodId, ShopCategory, ShopItem } from '@/domain/types';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

type FilterKey = 'all' | ShopCategory;

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'food', label: 'Food' },
  { key: 'accessory', label: 'Accessories' },
  { key: 'toy', label: 'Toys' },
  { key: 'decor', label: 'Garden' },
];

export default function ShopScreen() {
  const { colors, isNight, themeId } = useTheme();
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
    if (item.category === 'food') {
      flash(`Added ${item.name} to your pantry! Feed cats in Collection.`);
    } else if (item.category === 'accessory') {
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
    } else if (item.category === 'toy' || item.category === 'decor') {
      const placed = state.placedGardenItems.includes(item.id);
      haptics.select();
      toggleGardenItem(item.id);
      flash(
        placed ? `Stored ${item.name} safely.` : `Placed ${item.name} in the Garden!`,
      );
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeId === 'glass' ? 'transparent' : colors.cream }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.ink }]}>Fish Shop</Text>
            <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
              Convert fish into meals, gear & garden dreams
            </Text>
          </View>
          <FishPill count={state.fish} />
        </View>

        {toast ? (
          <View
            style={[
              styles.toast,
              { backgroundColor: colors.sageSoft, borderColor: colors.sage },
            ]}
          >
            <Sparkles size={15} color={isNight ? colors.sage : colors.sageDark} />
            <Text style={[styles.toastText, { color: isNight ? colors.sage : colors.sageDark }]}>
              {toast}
            </Text>
          </View>
        ) : (
          <SoftCard
            tint={colors.skySoft}
            borderColor={isNight ? '#35516B' : '#CBE3F7'}
            lipColor={isNight ? '#21364A' : '#A9CDEC'}
            lipHeight={3}
            contentStyle={styles.bannerContent}
          >
            <FishIcon size={30} color={colors.sky} accent="#D4ECFD" />
            <View style={styles.bannerTextWrap}>
              <Text style={[styles.bannerTitle, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                1 focus minute = 1 fish
              </Text>
              <Text style={[styles.bannerSub, { color: colors.inkSoft }]}>
                Feed cats milk or meat to keep them energetic & protect your streak!
              </Text>
            </View>
          </SoftCard>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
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
                style={[
                  styles.filterChip,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                  active && { backgroundColor: colors.skySoft, borderColor: colors.sky },
                ]}
              >
                <Text
                  style={[
                    styles.filterLabel,
                    { color: active ? (isNight ? '#A9D6FA' : colors.skyDark) : colors.inkMuted },
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.list}>
          {items.map((item) => {
            const isFood = item.category === 'food';
            const foodQty = isFood ? state.pantry[item.id as FoodId] ?? 0 : 0;
            const owned = !isFood && state.ownedItems.includes(item.id);
            const affordable = state.fish >= item.price;
            const isEquipped = item.category === 'accessory' && activeCat.accessoryId === item.id;
            const isPlaced =
              (item.category === 'toy' || item.category === 'decor') &&
              state.placedGardenItems.includes(item.id);

            return (
              <SoftCard
                key={item.id}
                borderColor={owned ? colors.sage : colors.border}
                lipColor={owned ? colors.sageDark : colors.lipNeutral}
                lipHeight={4}
                contentStyle={styles.itemCard}
              >
                <View
                  style={[
                    styles.previewBox,
                    { backgroundColor: isNight ? colors.creamMuted : item.accentBg },
                  ]}
                >
                  {isFood ? (
                    <FoodSvg foodId={item.id as FoodId} size={60} />
                  ) : item.category === 'accessory' ? (
                    <AccessoryPreview accessoryId={item.id as AccessoryId} size={58} />
                  ) : (
                    <GardenDecorSvg itemId={item.id} size={62} />
                  )}
                </View>

                <View style={styles.itemInfo}>
                  <View style={styles.itemTopRow}>
                    <Text style={[styles.itemName, { color: colors.ink }]}>{item.name}</Text>
                    <BadgePill
                      label={isFood ? `PANTRY ×${foodQty}` : item.category.toUpperCase()}
                      bg={isNight ? colors.creamMuted : item.accentBg}
                      ink={isNight ? colors.inkSoft : item.accentInk}
                    />
                  </View>
                  <Text style={[styles.itemDesc, { color: colors.inkSoft }]}>{item.description}</Text>

                  <View style={styles.actionRow}>
                    {owned ? (
                      <>
                        <View style={[styles.ownedPill, { backgroundColor: colors.sageSoft }]}>
                          <Check size={13} color={isNight ? colors.sage : colors.sageDark} strokeWidth={3} />
                          <Text style={[styles.ownedText, { color: isNight ? colors.sage : colors.sageDark }]}>
                            Owned
                          </Text>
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
                          <Text style={[styles.priceText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                            {item.price}
                          </Text>
                        </View>
                        <TactileButton
                          label={affordable ? (isFood ? 'Buy +1' : 'Buy') : `Need ${item.price - state.fish}`}
                          size="sm"
                          variant={affordable ? (isFood ? 'peach' : 'sky') : 'cream'}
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
  safe: { flex: 1 },
  scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontFamily: fonts.black, fontSize: 26, lineHeight: 30 },
  subtitle: { fontFamily: fonts.semiBold, fontSize: 12 },
  bannerContent: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  bannerTextWrap: { flex: 1, gap: 1 },
  bannerTitle: { fontFamily: fonts.extraBold, fontSize: 14 },
  bannerSub: { fontFamily: fonts.semiBold, fontSize: 12 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: radii.lg, paddingVertical: 12, paddingHorizontal: 14 },
  toastText: { flex: 1, fontFamily: fonts.extraBold, fontSize: 13 },
  filterRow: { gap: 8, paddingVertical: 1 },
  filterChip: { alignItems: 'center', justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 16, borderRadius: radii.pill, borderWidth: 1.5 },
  filterLabel: { fontFamily: fonts.extraBold, fontSize: 12 },
  list: { gap: 12 },
  itemCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  previewBox: { width: 78, height: 78, borderRadius: radii.md + 4, alignItems: 'center', justifyContent: 'center' },
  itemInfo: { flex: 1, gap: 4 },
  itemTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  itemName: { fontFamily: fonts.black, fontSize: 16, flexShrink: 1 },
  itemDesc: { fontFamily: fonts.semiBold, fontSize: 12, lineHeight: 16 },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  priceText: { fontFamily: fonts.black, fontSize: 16, fontVariant: ['tabular-nums'] },
  ownedPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radii.pill },
  ownedText: { fontFamily: fonts.extraBold, fontSize: 11 },
});
