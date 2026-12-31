import { useRouter } from 'expo-router';
import { Check, Lock, Pencil, Store, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccessoryPreview } from '@/components/cat/AccessoryLayer';
import { CatIllustration } from '@/components/cat/CatIllustration';
import { FoodSvg } from '@/components/ui/FoodIcons';
import { FishIcon, HeartIcon } from '@/components/ui/Icons';
import { SoftCard } from '@/components/ui/SoftCard';
import { BadgePill, FishPill } from '@/components/ui/StatusPills';
import { TactileButton } from '@/components/ui/TactileButton';
import { CAT_CATALOG, CAT_MAP, COLLAR_COLORS, SHOP_CATALOG } from '@/domain/catalog';
import type { AccessoryId, CatId, FoodId } from '@/domain/types';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

const FOOD_IDS: readonly FoodId[] = ['food-milk', 'food-salmon', 'food-meat'];

export default function CatsScreen() {
  const router = useRouter();
  const { colors, isNight } = useTheme();
  const {
    state,
    unlockedCats,
    unlockCat,
    selectActiveCat,
    customizeCat,
    feedCat,
    getCatVitality,
  } = useFocusCat();

  const [selectedId, setSelectedId] = useState<CatId>(state.activeCatId);
  const [notice, setNotice] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');

  const breed = CAT_MAP[selectedId];
  const owned = state.cats[selectedId];
  const isActive = state.activeCatId === selectedId;
  const vitality = owned ? getCatVitality(owned) : null;
  const ownedAccessories = SHOP_CATALOG.filter(
    (item) => item.category === 'accessory' && state.ownedItems.includes(item.id),
  );
  const foodItems = SHOP_CATALOG.filter((item) => item.category === 'food');

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 2400);
  };

  const handleSelectCat = (id: CatId) => {
    haptics.select();
    setSelectedId(id);
    setEditingName(false);
  };

  const handleStartRename = () => {
    if (!owned) return;
    haptics.tap();
    setDraftName(owned.nickname || breed.name);
    setEditingName(true);
  };

  const handleSaveRename = () => {
    if (!owned) return;
    const trimmed = draftName.trim();
    const res = customizeCat(selectedId, { nickname: trimmed });
    if (res.ok) {
      haptics.success();
      const nextName = res.state.cats[selectedId]?.nickname || breed.name;
      flashNotice(`Named your ${breed.breedLabel} “${nextName}”!`);
    }
    setEditingName(false);
  };

  const handleFeed = (foodId: FoodId) => {
    if (!owned || !vitality) return;
    if (vitality.energy >= 100) {
      haptics.warning();
      flashNotice(`${owned.nickname || breed.name} is already full (100%) — no food used!`);
      return;
    }
    const res = feedCat(selectedId, foodId);
    if (!res.ok) {
      haptics.warning();
      if (res.error) flashNotice(res.error);
      return;
    }
    haptics.success();
    const foodName = SHOP_CATALOG.find((i) => i.id === foodId)?.name ?? 'treat';
    flashNotice(`${owned.nickname || breed.name} loved the ${foodName}!`);
  };

  const handleUnlock = (catId: CatId) => {
    const res = unlockCat(catId);
    if (res.ok) {
      haptics.success();
      setSelectedId(catId);
      setEditingName(false);
      flashNotice(`Welcome home, ${CAT_MAP[catId].name}! Tap the pencil to rename.`);
    } else {
      haptics.warning();
      if (res.error) flashNotice(res.error);
    }
  };

  const handleEquipAccessory = (accId: AccessoryId | null) => {
    if (!owned) return;
    haptics.select();
    customizeCat(selectedId, { accessoryId: accId });
  };

  const handleCollarChange = (collarId: string) => {
    if (!owned) return;
    haptics.select();
    customizeCat(selectedId, { collarColorId: collarId });
  };

  const heroMood = !owned
    ? 'curious'
    : vitality?.wellness === 'weak'
      ? 'weak'
      : vitality?.wellness === 'tired'
        ? 'tired'
        : 'happy';

  const energyColor =
    vitality?.wellness === 'weak'
      ? colors.blush
      : vitality?.wellness === 'tired'
        ? colors.honey
        : vitality?.wellness === 'hungry'
          ? colors.peach
          : colors.sage;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.cream }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.ink }]}>Cat Collection</Text>
            <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
              {unlockedCats.length} of {CAT_CATALOG.length} cats adopted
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

        {notice ? (
          <View
            style={[
              styles.noticeBanner,
              { backgroundColor: colors.lavenderSoft, borderColor: colors.lavender },
            ]}
          >
            <Text style={[styles.noticeText, { color: isNight ? colors.lavender : colors.lavenderDark }]}>
              {notice}
            </Text>
          </View>
        ) : null}

        <SoftCard
          tint={isNight ? colors.creamCard : breed.accentBg}
          borderColor={colors.borderStrong}
          lipColor={colors.lipNeutral}
          lipHeight={5}
          radius={radii.xl}
        >
          <View style={styles.heroTop}>
            <View style={styles.heroStage}>
              <View
                style={[
                  styles.heroGlow,
                  { backgroundColor: isNight ? colors.creamMuted : 'rgba(255,255,255,0.72)' },
                ]}
              />
              <CatIllustration
                catId={breed.id}
                accessoryId={owned?.accessoryId ?? null}
                collarColorId={owned?.collarColorId ?? 'peach'}
                mood={heroMood}
                size={132}
              />
            </View>

            <View style={styles.heroMeta}>
              {editingName && owned ? (
                <View style={styles.renameRow}>
                  <TextInput
                    value={draftName}
                    onChangeText={setDraftName}
                    placeholder={breed.name}
                    placeholderTextColor={colors.inkMuted}
                    maxLength={16}
                    autoFocus
                    onSubmitEditing={handleSaveRename}
                    returnKeyType="done"
                    style={[
                      styles.renameInput,
                      {
                        color: colors.ink,
                        backgroundColor: colors.creamCard,
                        borderColor: colors.peach,
                      },
                    ]}
                    accessibilityLabel="Cat custom name"
                  />
                  <Pressable
                    onPress={handleSaveRename}
                    style={[styles.renameIconBtn, { backgroundColor: colors.sageSoft }]}
                    accessibilityRole="button"
                    accessibilityLabel="Save cat name"
                  >
                    <Check size={15} color={isNight ? colors.sage : colors.sageDark} strokeWidth={3} />
                  </Pressable>
                  <Pressable
                    onPress={() => setEditingName(false)}
                    style={[styles.renameIconBtn, { backgroundColor: colors.creamMuted }]}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel rename"
                  >
                    <X size={15} color={colors.inkSoft} strokeWidth={2.6} />
                  </Pressable>
                </View>
              ) : (
                <View style={styles.nameRow}>
                  <Text style={[styles.heroName, { color: colors.ink }]}>
                    {owned?.nickname || breed.name}
                  </Text>
                  {owned ? (
                    <Pressable
                      onPress={handleStartRename}
                      accessibilityRole="button"
                      accessibilityLabel="Rename cat"
                      style={[
                        styles.editNameBtn,
                        { backgroundColor: isNight ? colors.creamMuted : 'rgba(255,255,255,0.85)' },
                      ]}
                    >
                      <Pencil size={13} color={colors.inkSoft} strokeWidth={2.5} />
                    </Pressable>
                  ) : null}
                  {isActive ? (
                    <BadgePill
                      label="ACTIVE"
                      bg={colors.peachSoft}
                      ink={isNight ? colors.peach : colors.peachDark}
                    />
                  ) : null}
                </View>
              )}

              <Text style={[styles.heroBreed, { color: colors.inkSoft }]}>{breed.breedLabel}</Text>
              <Text style={[styles.heroPersonality, { color: isNight ? colors.peach : colors.peachDark }]}>
                {breed.personality}
              </Text>
              <Text style={[styles.heroFav, { color: colors.inkMuted }]}>
                Loves: {breed.favoriteThing}
              </Text>

              {owned && vitality ? (
                <>
                  <View style={styles.heroStats}>
                    <View
                      style={[
                        styles.miniStat,
                        { backgroundColor: isNight ? colors.creamMuted : 'rgba(255,255,255,0.82)' },
                      ]}
                    >
                      <HeartIcon size={13} color={colors.blush} />
                      <Text style={[styles.miniStatText, { color: colors.inkSoft }]}>
                        {owned.affection}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.miniStat,
                        { backgroundColor: isNight ? colors.creamMuted : 'rgba(255,255,255,0.82)' },
                      ]}
                    >
                      <Text style={[styles.miniStatText, { color: colors.inkSoft }]}>
                        {owned.sessionsCompleted}{' '}
                        {owned.sessionsCompleted === 1 ? 'session' : 'sessions'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.energyBox}>
                    <View style={styles.energyLabelRow}>
                      <Text style={[styles.energyLabel, { color: colors.inkSoft }]}>
                        {vitality.statusLabel}
                      </Text>
                      <Text style={[styles.energyPct, { color: colors.ink }]}>
                        {vitality.energy}%
                      </Text>
                    </View>
                    <View style={[styles.energyTrack, { backgroundColor: colors.creamMuted }]}>
                      <View
                        style={[
                          styles.energyFill,
                          { width: `${vitality.energy}%`, backgroundColor: energyColor },
                        ]}
                      />
                    </View>
                  </View>
                </>
              ) : null}
            </View>
          </View>

          {owned ? (
            <View style={[styles.customBox, { borderTopColor: colors.border }]}>
              {/* Feed Pantry Strip */}
              <View style={styles.accHeader}>
                <Text style={[styles.customLabel, { color: colors.inkSoft }]}>Feed Your Cat</Text>
                <Pressable
                  onPress={() => {
                    haptics.select();
                    router.push('/(tabs)/shop');
                  }}
                  style={[styles.getMoreBtn, { backgroundColor: colors.skySoft }]}
                >
                  <Store size={12} color={isNight ? '#A9D6FA' : colors.skyDark} />
                  <Text style={[styles.getMoreText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                    Buy Food
                  </Text>
                </Pressable>
              </View>

              <View style={styles.foodRow}>
                {FOOD_IDS.map((foodId) => {
                  const item = foodItems.find((i) => i.id === foodId)!;
                  const qty = state.pantry[foodId] ?? 0;
                  const isFull = (vitality?.energy ?? 100) >= 100;
                  return (
                    <Pressable
                      key={foodId}
                      onPress={() => handleFeed(foodId)}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: isFull || qty <= 0 }}
                      accessibilityLabel={`Feed ${item.name}, ${qty} left${isFull ? ', cat is full' : ''}`}
                      style={[
                        styles.foodTile,
                        {
                          backgroundColor: isNight ? colors.creamMuted : 'rgba(255,255,255,0.88)',
                          borderColor: !isFull && qty > 0 ? colors.sage : colors.border,
                          opacity: !isFull && qty > 0 ? 1 : 0.52,
                        },
                      ]}
                    >
                      <FoodSvg foodId={foodId} size={34} />
                      <Text style={[styles.foodName, { color: colors.ink }]} numberOfLines={1}>
                        {foodId === 'food-salmon'
                          ? 'Salmon'
                          : foodId === 'food-milk'
                            ? 'Milk'
                            : 'Meat'}
                      </Text>
                      <Text
                        style={[
                          styles.foodQty,
                          {
                            color: isFull
                              ? colors.inkMuted
                              : qty > 0
                                ? isNight
                                  ? colors.sage
                                  : colors.sageDark
                                : colors.inkMuted,
                          },
                        ]}
                      >
                        {isFull ? 'Full' : `×${qty}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={[styles.needMoreText, { color: colors.inkMuted, textAlign: 'left', fontSize: 11 }]}>
                Day 2 unfed: -26% energy • Day 3+: Tired • Day 5+: Weak • Full cats won’t waste food.
              </Text>

              {/* Collar Color Swatches */}
              <Text style={[styles.customLabel, { color: colors.inkSoft, marginTop: 4 }]}>
                Collar Color
              </Text>
              <View style={styles.swatchRow}>
                {COLLAR_COLORS.map((collar) => {
                  const chosen = owned.collarColorId === collar.id;
                  return (
                    <Pressable
                      key={collar.id}
                      onPress={() => handleCollarChange(collar.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`${collar.label} collar`}
                      style={[
                        styles.swatch,
                        { backgroundColor: collar.hex },
                        chosen && { borderColor: colors.ink, transform: [{ scale: 1.08 }] },
                      ]}
                    >
                      {chosen ? <Check size={14} color="#FFFFFF" strokeWidth={3.2} /> : null}
                    </Pressable>
                  );
                })}
              </View>

              {/* Accessories */}
              <View style={styles.accHeader}>
                <Text style={[styles.customLabel, { color: colors.inkSoft }]}>Accessory</Text>
                <Pressable
                  onPress={() => {
                    haptics.select();
                    router.push('/(tabs)/shop');
                  }}
                  style={[styles.getMoreBtn, { backgroundColor: colors.skySoft }]}
                >
                  <Store size={12} color={isNight ? '#A9D6FA' : colors.skyDark} />
                  <Text style={[styles.getMoreText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                    Shop More
                  </Text>
                </Pressable>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.accStrip}>
                <Pressable
                  onPress={() => handleEquipAccessory(null)}
                  style={[
                    styles.accChip,
                    { backgroundColor: isNight ? colors.creamMuted : 'rgba(255,255,255,0.88)', borderColor: colors.border },
                    owned.accessoryId === null && { borderColor: colors.peach, backgroundColor: colors.creamCard, borderWidth: 2 },
                  ]}
                >
                  <Text style={[styles.accNoneText, { color: colors.inkSoft }]}>None</Text>
                </Pressable>

                {ownedAccessories.map((item) => {
                  const activeAcc = owned.accessoryId === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => handleEquipAccessory(item.id as AccessoryId)}
                      style={[
                        styles.accChip,
                        { backgroundColor: isNight ? colors.creamMuted : 'rgba(255,255,255,0.88)', borderColor: colors.border },
                        activeAcc && { borderColor: colors.peach, backgroundColor: colors.creamCard, borderWidth: 2 },
                      ]}
                    >
                      <AccessoryPreview accessoryId={item.id as AccessoryId} size={32} />
                      <Text style={[styles.accChipText, { color: colors.inkSoft }]} numberOfLines={1}>
                        {item.name.split(' ')[0]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {!isActive ? (
                <TactileButton
                  label={`Focus with ${owned.nickname || breed.name}`}
                  variant="peach"
                  size="md"
                  fullWidth
                  onPress={() => {
                    selectActiveCat(selectedId);
                    flashNotice(`${owned.nickname || breed.name} is now your focus buddy!`);
                  }}
                  style={styles.actionBtn}
                />
              ) : null}
            </View>
          ) : (
            <View style={styles.unlockBox}>
              <TactileButton
                label={`Adopt ${breed.name} for ${breed.unlockCost} fish`}
                variant={state.fish >= breed.unlockCost ? 'lavender' : 'cream'}
                size="md"
                fullWidth
                disabled={state.fish < breed.unlockCost}
                icon={
                  state.fish >= breed.unlockCost ? (
                    <FishIcon size={18} color="#FFFFFF" accent="#D8F0FF" />
                  ) : (
                    <Lock size={16} color={colors.inkMuted} />
                  )
                }
                onPress={() => handleUnlock(breed.id)}
              />
              {state.fish < breed.unlockCost ? (
                <Text style={[styles.needMoreText, { color: colors.inkMuted }]}>
                  Earn {breed.unlockCost - state.fish} more fish by focusing (1 min = 1 fish).
                </Text>
              ) : null}
            </View>
          )}
        </SoftCard>

        <Text style={[styles.gridTitle, { color: colors.ink }]}>All Cats</Text>
        <View style={styles.grid}>
          {CAT_CATALOG.map((cat) => {
            const catOwned = state.cats[cat.id];
            const catVit = catOwned ? getCatVitality(catOwned) : null;
            const selected = selectedId === cat.id;
            const active = state.activeCatId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => handleSelectCat(cat.id)}
                style={styles.gridItem}
              >
                <SoftCard
                  tint={selected ? (isNight ? colors.lavenderSoft : cat.accentBg) : colors.creamCard}
                  borderColor={selected ? colors.lavender : colors.border}
                  lipColor={selected ? colors.lavenderDark : colors.lipNeutral}
                  lipHeight={selected ? 4 : 3}
                  contentStyle={styles.gridCard}
                >
                  {active ? (
                    <View style={styles.gridBadge}>
                      <BadgePill
                        label="ACTIVE"
                        bg={colors.peachSoft}
                        ink={isNight ? colors.peach : colors.peachDark}
                      />
                    </View>
                  ) : !catOwned ? (
                    <View style={styles.gridBadge}>
                      <Lock size={13} color={colors.inkMuted} />
                    </View>
                  ) : null}

                  <View style={[styles.catThumb, !catOwned && styles.lockedThumb]}>
                    <CatIllustration
                      catId={cat.id}
                      accessoryId={catOwned?.accessoryId ?? null}
                      collarColorId={catOwned?.collarColorId ?? 'peach'}
                      mood={
                        !catOwned
                          ? 'resting'
                          : catVit?.wellness === 'weak'
                            ? 'weak'
                            : catVit?.wellness === 'tired'
                              ? 'tired'
                              : 'curious'
                      }
                      size={82}
                      showShadow={false}
                    />
                  </View>

                  <Text style={[styles.gridName, { color: colors.ink }]} numberOfLines={1}>
                    {catOwned?.nickname || cat.name}
                  </Text>
                  <Text style={[styles.gridBreed, { color: colors.inkMuted }]}>{cat.breedLabel}</Text>

                  {catOwned ? (
                    <Text
                      style={[
                        styles.ownedTag,
                        {
                          backgroundColor:
                            catVit?.wellness === 'weak'
                              ? colors.blushSoft
                              : catVit?.wellness === 'tired'
                                ? colors.honeySoft
                                : colors.sageSoft,
                          color:
                            catVit?.wellness === 'weak'
                              ? colors.blushDark
                              : catVit?.wellness === 'tired'
                                ? colors.honeyDark
                                : isNight
                                  ? colors.sage
                                  : colors.sageDark,
                        },
                      ]}
                    >
                      {catVit?.wellness === 'weak'
                        ? 'Weak'
                        : catVit?.wellness === 'tired'
                          ? 'Tired'
                          : 'Unlocked'}
                    </Text>
                  ) : (
                    <View style={[styles.costPill, { backgroundColor: colors.skySoft }]}>
                      <FishIcon size={13} color={colors.sky} accent="#CBE8FB" />
                      <Text style={[styles.costText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                        {cat.unlockCost}
                      </Text>
                    </View>
                  )}
                </SoftCard>
              </Pressable>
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
  subtitle: { fontFamily: fonts.semiBold, fontSize: 13 },
  noticeBanner: { borderWidth: 1.5, borderRadius: radii.md, paddingVertical: 9, paddingHorizontal: 14 },
  noticeText: { fontFamily: fonts.extraBold, fontSize: 13, textAlign: 'center' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroStage: { width: 132, height: 132, alignItems: 'center', justifyContent: 'center' },
  heroGlow: { position: 'absolute', width: 120, height: 120, borderRadius: 60 },
  heroMeta: { flex: 1, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  heroName: { fontFamily: fonts.black, fontSize: 22 },
  editNameBtn: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  renameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  renameInput: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: radii.sm,
    paddingHorizontal: 9,
    paddingVertical: 4,
    fontFamily: fonts.extraBold,
    fontSize: 15,
  },
  renameIconBtn: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  heroBreed: { fontFamily: fonts.bold, fontSize: 12 },
  heroPersonality: { fontFamily: fonts.extraBold, fontSize: 12, marginTop: 1 },
  heroFav: { fontFamily: fonts.semiBold, fontSize: 11 },
  heroStats: { flexDirection: 'row', gap: 6, marginTop: 4 },
  miniStat: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.pill },
  miniStatText: { fontFamily: fonts.extraBold, fontSize: 11 },
  energyBox: { marginTop: 6, gap: 3 },
  energyLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  energyLabel: { fontFamily: fonts.bold, fontSize: 10 },
  energyPct: { fontFamily: fonts.extraBold, fontSize: 10, fontVariant: ['tabular-nums'] },
  energyTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  energyFill: { height: '100%', borderRadius: 4 },
  customBox: { marginTop: 12, paddingTop: 12, borderTopWidth: 1.5, gap: 8 },
  customLabel: { fontFamily: fonts.extraBold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  foodRow: { flexDirection: 'row', gap: 8 },
  foodTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  foodName: { fontFamily: fonts.extraBold, fontSize: 12 },
  foodQty: { fontFamily: fonts.black, fontSize: 12, fontVariant: ['tabular-nums'] },
  swatchRow: { flexDirection: 'row', gap: 10 },
  swatch: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.8)' },
  accHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  getMoreBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radii.pill },
  getMoreText: { fontFamily: fonts.extraBold, fontSize: 11 },
  accStrip: { gap: 8, paddingVertical: 2 },
  accChip: { minWidth: 66, height: 54, borderRadius: radii.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  accNoneText: { fontFamily: fonts.extraBold, fontSize: 12 },
  accChipText: { fontFamily: fonts.bold, fontSize: 10, marginTop: -2 },
  actionBtn: { marginTop: 6 },
  unlockBox: { marginTop: 12, gap: 6 },
  needMoreText: { fontFamily: fonts.semiBold, fontSize: 12, textAlign: 'center' },
  gridTitle: { fontFamily: fonts.black, fontSize: 18, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridItem: { width: '48.3%' },
  gridCard: { alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8 },
  gridBadge: { position: 'absolute', top: 8, right: 8, zIndex: 4 },
  catThumb: { marginVertical: 2 },
  lockedThumb: { opacity: 0.72 },
  gridName: { fontFamily: fonts.extraBold, fontSize: 15 },
  gridBreed: { fontFamily: fonts.semiBold, fontSize: 11 },
  ownedTag: { marginTop: 6, fontFamily: fonts.extraBold, fontSize: 11, paddingHorizontal: 10, paddingVertical: 3, borderRadius: radii.pill, overflow: 'hidden' },
  costPill: { marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 3, borderRadius: radii.pill },
  costText: { fontFamily: fonts.extraBold, fontSize: 12 },
});
