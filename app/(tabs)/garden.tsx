import { useRouter } from 'expo-router';
import { Eye, EyeOff, HelpCircle, Plus, Sparkles, Store } from 'lucide-react-native';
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
  const { colors, isNight } = useTheme();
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
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.cream }]} edges={['top']}>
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
                  <FoodSvg foodId={foodId} size={32} />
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
                  size={66}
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

        {/* Toys & Decorations */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.ink }]}>Garden Toys & Decor</Text>
          <Pressable
            onPress={() => {
              haptics.select();
              router.push('/(tabs)/shop');
            }}
            style={[styles.shopLink, { backgroundColor: colors.skySoft }]}
          >
            <Store size={14} color={isNight ? '#A9D6FA' : colors.skyDark} />
            <Text style={[styles.shopLinkText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
              Visit Shop
            </Text>
          </Pressable>
        </View>

        {ownedGardenItems.length === 0 ? (
          <SoftCard lipHeight={3} contentStyle={styles.emptyContent}>
            <GardenDecorSvg itemId="dec-bonsai" size={58} />
            <View style={styles.emptyCopy}>
              <Text style={[styles.emptyTitle, { color: colors.ink }]}>Make your meadow extra cozy</Text>
              <Text style={[styles.emptySub, { color: colors.inkMuted }]}>
                Shop 18+ toys & garden landmarks like Sakura Bonsai, Sun Tent & Cactus Scratcher.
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
                    <GardenDecorSvg itemId={item.id} size={46} />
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
                        <Eye size={12} color={isNight ? colors.sage : colors.sageDark} />
                      ) : (
                        <EyeOff size={12} color={colors.inkMuted} />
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
        )}

        <View style={[styles.tipFooter, { backgroundColor: colors.sageSoft, borderColor: colors.border }]}>
          <Sparkles size={14} color={isNight ? colors.sage : colors.sageDark} />
          <Text style={[styles.tipFooterText, { color: isNight ? colors.sage : colors.sageDark }]}>
            Complete focus sessions to earn fish (1 min = 1 fish) and grow your cat sanctuary.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl, gap: 13 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontFamily: fonts.black, fontSize: 26, lineHeight: 30 },
  subtitle: { fontFamily: fonts.semiBold, fontSize: 12 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: radii.lg, paddingVertical: 10, paddingHorizontal: 14 },
  toastText: { flex: 1, fontFamily: fonts.bold, fontSize: 13 },
  pantryCard: { padding: 12, gap: 10 },
  pantryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pantryTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pantryTitle: { fontFamily: fonts.black, fontSize: 15 },
  helpBtn: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  infoBox: { borderRadius: radii.md, borderWidth: 1, padding: 10 },
  infoText: { fontFamily: fonts.semiBold, fontSize: 11, lineHeight: 16 },
  foodRow: { flexDirection: 'row', gap: 8 },
  foodChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 7, paddingHorizontal: 6, borderRadius: radii.md, borderWidth: 1.5 },
  foodLabel: { fontFamily: fonts.extraBold, fontSize: 12 },
  foodHint: { fontFamily: fonts.bold, fontSize: 10, marginTop: -1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  sectionTitle: { fontFamily: fonts.black, fontSize: 18 },
  catStrip: { gap: 10, paddingVertical: 2 },
  visitorCard: { width: 146 },
  visitorContent: { alignItems: 'center', paddingVertical: 11, paddingHorizontal: 10, gap: 4 },
  visitorName: { fontFamily: fonts.extraBold, fontSize: 13 },
  affectionRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  affectionText: { fontFamily: fonts.bold, fontSize: 11 },
  healthTrack: { width: '100%', height: 7, borderRadius: 4, overflow: 'hidden', marginTop: 2 },
  healthFill: { height: '100%', borderRadius: 4 },
  healthStatus: { fontFamily: fonts.extraBold, fontSize: 10 },
  visitorBtns: { flexDirection: 'row', gap: 6, marginTop: 4, width: '100%' },
  petChip: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: radii.pill },
  petChipText: { fontFamily: fonts.extraBold, fontSize: 12 },
  addCatCard: { width: 96, borderRadius: radii.lg, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14 },
  addIconCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  addCatText: { fontFamily: fonts.extraBold, fontSize: 12 },
  shopLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.pill },
  shopLinkText: { fontFamily: fonts.extraBold, fontSize: 11 },
  emptyContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emptyCopy: { flex: 1, gap: 2 },
  emptyTitle: { fontFamily: fonts.extraBold, fontSize: 14 },
  emptySub: { fontFamily: fonts.semiBold, fontSize: 12 },
  decorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  decorTileWrap: { width: '48%' },
  decorTile: { alignItems: 'center', paddingVertical: 12, paddingHorizontal: 10, gap: 4 },
  decorName: { fontFamily: fonts.extraBold, fontSize: 13 },
  placeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.pill, marginTop: 2 },
  placeText: { fontFamily: fonts.extraBold, fontSize: 11 },
  tipFooter: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: radii.lg, paddingVertical: 10, paddingHorizontal: 12 },
  tipFooterText: { flex: 1, fontFamily: fonts.bold, fontSize: 12 },
});
