import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, Eye, EyeOff, HelpCircle, Plus, Sparkles, Store } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CatIllustration } from '@/components/cat/CatIllustration';
import { GardenDecorSvg } from '@/components/garden/GardenDecor';
import { GardenScene } from '@/components/garden/GardenScene';
import { FoodSvg } from '@/components/ui/FoodIcons';
import { HeartIcon } from '@/components/ui/Icons';
import { SoftCard } from '@/components/ui/SoftCard';
import { BadgePill, FishPill } from '@/components/ui/StatusPills';
import { TactileButton } from '@/components/ui/TactileButton';
import { CAT_MAP, SHOP_CATALOG, SHOP_MAP } from '@/domain/catalog';
import type { FoodId, OwnedCatState } from '@/domain/types';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

const FOOD_IDS: readonly FoodId[] = ['food-milk', 'food-salmon', 'food-meat'];

const PURR_LINES = [
  'purred happily and curled near the pond!',
  'gave a tiny head-boop and wagged its tail!',
  'loved the gentle pats in the garden!',
  'blinked slowly and sent you a cozy heart!',
];

export default function GardenScreen() {
  const router = useRouter();
  const { colors, isNight, themeId } = useTheme();
  const {
    state,
    unlockedCats,
    gardenCats,
    petCat,
    feedCat,
    sendCatToGarden,
    toggleGardenItem,
    getCatVitality,
  } = useFocusCat();

  const [toast, setToast] = useState<string | null>(null);
  const [selectedFood, setSelectedFood] = useState<FoodId>('food-milk');
  const [showHealthInfo, setShowHealthInfo] = useState(false);
  const [showDecor, setShowDecor] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  const handlePet = (cat: OwnedCatState) => {
    petCat(cat.id);
    const line = PURR_LINES[Math.floor(Math.random() * PURR_LINES.length)];
    showToast(`${cat.nickname || CAT_MAP[cat.id].name} ${line}`);
  };

  const handleFeedInGarden = (cat: OwnedCatState) => {
    const vit = getCatVitality(cat);
    const name = cat.nickname || CAT_MAP[cat.id].name;
    if (vit.energy >= 100) {
      haptics.warning();
      showToast(`${name} is already full (100%) — no food used!`);
      return;
    }
    const res = feedCat(cat.id, selectedFood);
    if (!res.ok) {
      haptics.warning();
      showToast(res.error ?? 'Buy food in the Fish Shop first!');
      return;
    }
    haptics.success();
    const foodName = SHOP_MAP[selectedFood].name;
    showToast(`Fed ${name} ${foodName}! Energy restored.`);
  };

  const foodItems = SHOP_CATALOG.filter((item) => item.category === 'food');
  const ownedGardenItems = state.ownedItems
    .map((id) => SHOP_MAP[id])
    .filter((item) => item && (item.category === 'toy' || item.category === 'decor'));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeId === 'glass' ? 'transparent' : colors.cream }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.ink }]}>Cat Garden</Text>
            <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
              {isNight ? 'Fireflies & sleepy purrs under the moon' : 'Tap cats to pet or feed them right here'}
            </Text>
          </View>
          <FishPill
            count={state.fish}
            onPress={() => {
              haptics.select();
              router.push('/(tabs)/shop');
            }}
          />
        </View>

        {/* Big Panoramic Garden Meadow */}
        <GardenScene
          cats={gardenCats}
          placedItems={state.placedGardenItems}
          onPetCat={handlePet}
        />

        {toast ? (
          <View
            style={[
              styles.toast,
              { backgroundColor: colors.blushSoft, borderColor: colors.border },
            ]}
          >
            <HeartIcon size={16} color={colors.blush} />
            <Text style={[styles.toastText, { color: isNight ? colors.blush : colors.blushDark }]}>
              {toast}
            </Text>
          </View>
        ) : null}

        {/* Pantry & Feed Bar right in the Garden */}
        <SoftCard contentStyle={styles.pantryCard} lipHeight={3}>
          <View style={styles.pantryTop}>
            <View style={styles.pantryTitleRow}>
              <Text style={[styles.pantryTitle, { color: colors.ink }]}>Your Food Pantry</Text>
              <Pressable
                onPress={() => {
                  haptics.select();
                  setShowHealthInfo((prev) => !prev);
                }}
                accessibilityRole="button"
                accessibilityLabel="How cat energy is calculated"
                style={[styles.helpBtn, { backgroundColor: colors.creamMuted }]}
              >
                <HelpCircle size={14} color={colors.inkSoft} />
              </Pressable>
            </View>
            <Pressable
              onPress={() => {
                haptics.select();
                router.push('/(tabs)/shop');
              }}
              style={[styles.shopLink, { backgroundColor: colors.skySoft }]}
            >
              <Store size={13} color={isNight ? '#A9D6FA' : colors.skyDark} />
              <Text style={[styles.shopLinkText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                Buy Food
              </Text>
            </Pressable>
          </View>

          {showHealthInfo ? (
            <View style={[styles.infoBox, { backgroundColor: colors.creamMuted, borderColor: colors.border }]}>
              <Text style={[styles.infoText, { color: colors.inkSoft }]}>
                Energy starts at 100%. After 1 unfed day, cats lose 26% per day (Day 3+: Tired, Day 5+: Weak). You cannot waste food on a 100% full cat! A thriving cat also protects your streak for 1 missed day.
              </Text>
            </View>
          ) : null}

          <View style={styles.foodRow}>
            {FOOD_IDS.map((foodId) => {
              const item = foodItems.find((i) => i.id === foodId)!;
              const qty = state.pantry[foodId] ?? 0;
              const chosen = selectedFood === foodId;
              const shortLabel =
                foodId === 'food-milk' ? 'Milk' : foodId === 'food-salmon' ? 'Salmon' : 'Meat';
              return (
                <Pressable
                  key={foodId}
                  onPress={() => {
                    haptics.select();
                    setSelectedFood(foodId);
                  }}
                  style={[
                    styles.foodChip,
                    {
                      backgroundColor: chosen ? colors.peachSoft : colors.creamMuted,
                      borderColor: chosen ? colors.peach : colors.border,
                    },
                  ]}
                >
                  <FoodSvg foodId={foodId} size={24} />
                  <View>
                    <Text style={[styles.foodLabel, { color: colors.ink }]}>
                      {shortLabel} <Text style={{ color: qty > 0 ? colors.sageDark : colors.inkMuted }}>×{qty}</Text>
                    </Text>
                    <Text style={[styles.foodHint, { color: colors.inkMuted }]}>
                      +{item.energyRestore}%
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </SoftCard>

        {/* Garden Visitors with direct Pat + Feed buttons */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.ink }]}>Garden Visitors</Text>
          <BadgePill
            label={`${gardenCats.length}/${unlockedCats.length} here`}
            bg={colors.sageSoft}
            ink={isNight ? colors.sage : colors.sageDark}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catStrip}>
          {unlockedCats.map((cat) => {
            const breed = CAT_MAP[cat.id];
            const vit = getCatVitality(cat);
            const isFull = vit.energy >= 100;
            const feedQty = state.pantry[selectedFood] ?? 0;
            return (
              <SoftCard
                key={cat.id}
                style={styles.visitorCard}
                contentStyle={styles.visitorContent}
                tint={cat.inGarden ? colors.creamCard : colors.creamMuted}
                lipHeight={3}
              >
                <CatIllustration
                  catId={cat.id}
                  accessoryId={cat.accessoryId}
                  collarColorId={cat.collarColorId}
                  mood={
                    vit.wellness === 'weak'
                      ? 'weak'
                      : vit.wellness === 'tired'
                        ? 'tired'
                        : cat.inGarden
                          ? 'happy'
                          : 'curious'
                  }
                  size={50}
                  showShadow={false}
                />
                <Text style={[styles.visitorName, { color: colors.ink }]} numberOfLines={1}>
                  {cat.nickname || breed.name}
                </Text>
                <View style={styles.affectionRow}>
                  <HeartIcon size={12} color={colors.blush} />
                  <Text style={[styles.affectionText, { color: colors.inkMuted }]}>
                    {cat.affection} • {vit.energy}%
                  </Text>
                </View>

                {/* Health / Energy Meter lives right here in Garden */}
                <View style={[styles.healthTrack, { backgroundColor: colors.creamMuted }]}>
                  <View
                    style={[
                      styles.healthFill,
                      {
                        width: `${vit.energy}%`,
                        backgroundColor:
                          vit.wellness === 'weak'
                            ? colors.blush
                            : vit.wellness === 'tired'
                              ? colors.honey
                              : vit.wellness === 'hungry'
                                ? colors.peach
                                : colors.sage,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.healthStatus,
                    {
                      color:
                        vit.wellness === 'weak'
                          ? colors.blushDark
                          : vit.wellness === 'tired'
                            ? colors.honeyDark
                            : vit.wellness === 'hungry'
                              ? colors.peachDark
                              : isNight
                                ? colors.sage
                                : colors.sageDark,
                    },
                  ]}
                >
                  {vit.wellness === 'weak'
                    ? 'Weak'
                    : vit.wellness === 'tired'
                      ? 'Tired'
                      : vit.wellness === 'hungry'
                        ? 'Hungry'
                        : 'Healthy'}
                </Text>

                <View style={styles.visitorBtns}>
                  {cat.inGarden ? (
                    <Pressable
                      onPress={() => handlePet(cat)}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      style={[styles.petChip, { backgroundColor: colors.blushSoft }]}
                    >
                      <Text style={[styles.petChipText, { color: isNight ? colors.blush : colors.blushDark }]}>
                        Pat
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => {
                        haptics.press();
                        sendCatToGarden(cat.id);
                        showToast(`${cat.nickname || breed.name} trotted into the garden!`);
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      style={[styles.petChip, { backgroundColor: colors.sageSoft }]}
                    >
                      <Text style={[styles.petChipText, { color: isNight ? colors.sage : colors.sageDark }]}>
                        Invite
                      </Text>
                    </Pressable>
                  )}

                  <Pressable
                    onPress={() => handleFeedInGarden(cat)}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                    style={[
                      styles.petChip,
                      {
                        backgroundColor: isFull
                          ? colors.creamMuted
                          : feedQty > 0
                            ? colors.peachSoft
                            : colors.creamMuted,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.petChipText,
                        {
                          color: isFull
                            ? colors.inkMuted
                            : feedQty > 0
                              ? isNight
                                ? colors.peach
                                : colors.peachDark
                              : colors.inkMuted,
                        },
                      ]}
                    >
                      {isFull ? 'Full' : 'Feed'}
                    </Text>
                  </Pressable>
                </View>
              </SoftCard>
            );
          })}

          <Pressable
            onPress={() => {
              haptics.select();
              router.push('/(tabs)/cats');
            }}
            style={[
              styles.addCatCard,
              { backgroundColor: colors.lavenderSoft, borderColor: colors.lavender },
            ]}
          >
            <View style={[styles.addIconCircle, { backgroundColor: colors.creamCard }]}>
              <Plus size={22} color={isNight ? colors.lavender : colors.lavenderDark} strokeWidth={2.8} />
            </View>
            <Text style={[styles.addCatText, { color: isNight ? colors.lavender : colors.lavenderDark }]}>
              More Cats
            </Text>
          </Pressable>
        </ScrollView>

        {/* Toys & Decorations (Collapsible so Garden stays compact) */}
        <Pressable
          onPress={() => {
            haptics.select();
            setShowDecor((prev) => !prev);
          }}
          style={[
            styles.decorToggleBar,
            { backgroundColor: colors.creamCard, borderColor: colors.border },
          ]}
        >
          <View style={styles.pantryTitleRow}>
            <Text style={[styles.decorToggleTitle, { color: colors.ink }]}>
              Garden Toys &amp; Decor ({ownedGardenItems.length})
            </Text>
          </View>
          <View style={styles.decorToggleRight}>
            <Pressable
              onPress={() => {
                haptics.select();
                router.push('/(tabs)/shop');
              }}
              style={[styles.shopLink, { backgroundColor: colors.skySoft }]}
            >
              <Store size={12} color={isNight ? '#A9D6FA' : colors.skyDark} />
              <Text style={[styles.shopLinkText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                Shop
              </Text>
            </Pressable>
            {showDecor ? (
              <ChevronUp size={18} color={colors.inkSoft} />
            ) : (
              <ChevronDown size={18} color={colors.inkSoft} />
            )}
          </View>
        </Pressable>

        {showDecor ? (
          ownedGardenItems.length === 0 ? (
            <SoftCard lipHeight={3} contentStyle={styles.emptyContent}>
              <GardenDecorSvg itemId="dec-bonsai" size={48} />
              <View style={styles.emptyCopy}>
                <Text style={[styles.emptyTitle, { color: colors.ink }]}>Make your meadow cozy</Text>
                <Text style={[styles.emptySub, { color: colors.inkMuted }]}>
                  Shop 18+ toys &amp; landmarks like Sakura Bonsai &amp; Sun Tent.
                </Text>
              </View>
              <TactileButton
                label="Shop"
                size="sm"
                variant="sky"
                onPress={() => router.push('/(tabs)/shop')}
              />
            </SoftCard>
          ) : (
            <View style={styles.decorGrid}>
              {ownedGardenItems.map((item) => {
                const placed = state.placedGardenItems.includes(item.id);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      haptics.select();
                      toggleGardenItem(item.id);
                    }}
                    style={styles.decorTileWrap}
                  >
                    <SoftCard
                      tint={placed ? colors.creamCard : colors.creamMuted}
                      borderColor={placed ? colors.sage : colors.border}
                      lipColor={placed ? colors.sageDark : colors.lipNeutral}
                      lipHeight={3}
                      contentStyle={styles.decorTile}
                    >
                      <GardenDecorSvg itemId={item.id} size={40} />
                      <Text style={[styles.decorName, { color: colors.ink }]} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <View
                        style={[
                          styles.placeBadge,
                          { backgroundColor: placed ? colors.sageSoft : colors.creamMuted },
                        ]}
                      >
                        {placed ? (
                          <Eye size={11} color={isNight ? colors.sage : colors.sageDark} />
                        ) : (
                          <EyeOff size={11} color={colors.inkMuted} />
                        )}
                        <Text
                          style={[
                            styles.placeText,
                            { color: placed ? (isNight ? colors.sage : colors.sageDark) : colors.inkMuted },
                          ]}
                        >
                          {placed ? 'Shown' : 'Hidden'}
                        </Text>
                      </View>
                    </SoftCard>
                  </Pressable>
                );
              })}
            </View>
          )
        ) : null}

        <View style={[styles.tipFooter, { backgroundColor: colors.sageSoft, borderColor: colors.border }]}>
          <Sparkles size={13} color={isNight ? colors.sage : colors.sageDark} />
          <Text style={[styles.tipFooterText, { color: isNight ? colors.sage : colors.sageDark }]}>
            Earn fish from Focus, Daily Salah (+2 each, +5 for 5/5), and Habits (+3 each)!
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: 9 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  title: { fontFamily: fonts.black, fontSize: 22, lineHeight: 26 },
  subtitle: { fontFamily: fonts.semiBold, fontSize: 11.5 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: radii.md, paddingVertical: 8, paddingHorizontal: 12 },
  toastText: { flex: 1, fontFamily: fonts.bold, fontSize: 12 },
  pantryCard: { padding: 9, gap: 7 },
  pantryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pantryTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pantryTitle: { fontFamily: fonts.black, fontSize: 13.5 },
  helpBtn: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  infoBox: { borderRadius: radii.md, borderWidth: 1, padding: 8 },
  infoText: { fontFamily: fonts.semiBold, fontSize: 10.5, lineHeight: 14.5 },
  foodRow: { flexDirection: 'row', gap: 6 },
  foodChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 5, paddingHorizontal: 4, borderRadius: radii.sm + 2, borderWidth: 1.5 },
  foodLabel: { fontFamily: fonts.extraBold, fontSize: 11 },
  foodHint: { fontFamily: fonts.bold, fontSize: 9.5, marginTop: -2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 1 },
  sectionTitle: { fontFamily: fonts.black, fontSize: 16 },
  catStrip: { gap: 8, paddingVertical: 1 },
  visitorCard: { width: 126 },
  visitorContent: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 8, gap: 3 },
  visitorName: { fontFamily: fonts.extraBold, fontSize: 12 },
  affectionRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  affectionText: { fontFamily: fonts.bold, fontSize: 10 },
  healthTrack: { width: '100%', height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 1 },
  healthFill: { height: '100%', borderRadius: 3 },
  healthStatus: { fontFamily: fonts.extraBold, fontSize: 9.5 },
  visitorBtns: { flexDirection: 'row', gap: 5, marginTop: 3, width: '100%' },
  petChip: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, borderRadius: radii.pill },
  petChipText: { fontFamily: fonts.extraBold, fontSize: 11 },
  addCatCard: { width: 82, borderRadius: radii.lg, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10 },
  addIconCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  addCatText: { fontFamily: fonts.extraBold, fontSize: 11 },
  shopLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radii.pill },
  shopLinkText: { fontFamily: fonts.extraBold, fontSize: 10.5 },
  decorToggleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.lg,
    borderWidth: 1.5,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  decorToggleTitle: { fontFamily: fonts.black, fontSize: 14 },
  decorToggleRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emptyContent: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 },
  emptyCopy: { flex: 1, gap: 2 },
  emptyTitle: { fontFamily: fonts.extraBold, fontSize: 13 },
  emptySub: { fontFamily: fonts.semiBold, fontSize: 11 },
  decorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  decorTileWrap: { width: '48.2%' },
  decorTile: { alignItems: 'center', paddingVertical: 9, paddingHorizontal: 8, gap: 3 },
  decorName: { fontFamily: fonts.extraBold, fontSize: 12 },
  placeBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 2, borderRadius: radii.pill, marginTop: 1 },
  placeText: { fontFamily: fonts.extraBold, fontSize: 10 },
  tipFooter: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1.2, borderRadius: radii.md, paddingVertical: 8, paddingHorizontal: 10 },
  tipFooterText: { flex: 1, fontFamily: fonts.bold, fontSize: 11 },
});
