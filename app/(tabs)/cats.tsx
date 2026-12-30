import { useRouter } from 'expo-router';
import { Check, Lock, Store } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccessoryPreview } from '@/components/cat/AccessoryLayer';
import { CatIllustration } from '@/components/cat/CatIllustration';
import { FishIcon, HeartIcon } from '@/components/ui/Icons';
import { SoftCard } from '@/components/ui/SoftCard';
import { BadgePill, FishPill } from '@/components/ui/StatusPills';
import { TactileButton } from '@/components/ui/TactileButton';
import { CAT_CATALOG, CAT_MAP, COLLAR_COLORS, SHOP_CATALOG } from '@/domain/catalog';
import type { AccessoryId, CatId } from '@/domain/types';
import { useFocusCat } from '@/store/FocusCatContext';
import { colors, fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

export default function CatsScreen() {
  const router = useRouter();
  const {
    state,
    unlockedCats,
    unlockCat,
    selectActiveCat,
    customizeCat,
  } = useFocusCat();

  const [selectedId, setSelectedId] = useState<CatId>(state.activeCatId);
  const [notice, setNotice] = useState<string | null>(null);

  const breed = CAT_MAP[selectedId];
  const owned = state.cats[selectedId];
  const isActive = state.activeCatId === selectedId;
  const ownedAccessories = SHOP_CATALOG.filter(
    (item) => item.category === 'accessory' && state.ownedItems.includes(item.id),
  );

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 2200);
  };

  const handleUnlock = (catId: CatId) => {
    const res = unlockCat(catId);
    if (res.ok) {
      haptics.success();
      setSelectedId(catId);
      flashNotice(`Welcome home, ${CAT_MAP[catId].name}!`);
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

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Cat Collection</Text>
            <Text style={styles.subtitle}>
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
          <View style={styles.noticeBanner}>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        {/* Hero Spotlight & Customization Card */}
        <SoftCard
          tint={breed.accentBg}
          borderColor={colors.borderStrong}
          lipColor={colors.lipNeutral}
          lipHeight={5}
          radius={radii.xl}
        >
          <View style={styles.heroTop}>
            <View style={styles.heroStage}>
              <View style={styles.heroGlow} />
              <CatIllustration
                catId={breed.id}
                accessoryId={owned?.accessoryId ?? null}
                collarColorId={owned?.collarColorId ?? 'peach'}
                mood={owned ? 'happy' : 'curious'}
                size={136}
              />
            </View>

            <View style={styles.heroMeta}>
              <View style={styles.nameRow}>
                <Text style={styles.heroName}>{owned?.nickname || breed.name}</Text>
                {isActive ? (
                  <BadgePill label="ACTIVE" bg={colors.peachSoft} ink={colors.peachDark} />
                ) : null}
              </View>
              <Text style={styles.heroBreed}>{breed.breedLabel}</Text>
              <Text style={styles.heroPersonality}>{breed.personality}</Text>
              <Text style={styles.heroFav}>Loves: {breed.favoriteThing}</Text>

              {owned ? (
                <View style={styles.heroStats}>
                  <View style={styles.miniStat}>
                    <HeartIcon size={13} color={colors.blush} />
                    <Text style={styles.miniStatText}>{owned.affection}</Text>
                  </View>
                  <View style={styles.miniStat}>
                    <Text style={styles.miniStatText}>
                      {owned.sessionsCompleted}{' '}
                      {owned.sessionsCompleted === 1 ? 'session' : 'sessions'}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          </View>

          {owned ? (
            <View style={styles.customBox}>
              {/* Collar Color Swatches */}
              <Text style={styles.customLabel}>Collar Color</Text>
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
                        chosen && styles.swatchActive,
                      ]}
                    >
                      {chosen ? <Check size={14} color="#FFFFFF" strokeWidth={3.2} /> : null}
                    </Pressable>
                  );
                })}
              </View>

              {/* Accessories */}
              <View style={styles.accHeader}>
                <Text style={styles.customLabel}>Accessory</Text>
                <Pressable
                  onPress={() => {
                    haptics.select();
                    router.push('/(tabs)/shop');
                  }}
                  style={styles.getMoreBtn}
                >
                  <Store size={12} color={colors.skyDark} />
                  <Text style={styles.getMoreText}>Shop More</Text>
                </Pressable>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.accStrip}>
                <Pressable
                  onPress={() => handleEquipAccessory(null)}
                  style={[
                    styles.accChip,
                    owned.accessoryId === null && styles.accChipActive,
                  ]}
                >
                  <Text style={styles.accNoneText}>None</Text>
                </Pressable>

                {ownedAccessories.map((item) => {
                  const activeAcc = owned.accessoryId === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => handleEquipAccessory(item.id as AccessoryId)}
                      style={[styles.accChip, activeAcc && styles.accChipActive]}
                    >
                      <AccessoryPreview accessoryId={item.id as AccessoryId} size={32} />
                      <Text style={styles.accChipText} numberOfLines={1}>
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
                <Text style={styles.needMoreText}>
                  Earn {breed.unlockCost - state.fish} more fish by completing focus sessions!
                </Text>
              ) : null}
            </View>
          )}
        </SoftCard>

        {/* Roster Grid */}
        <Text style={styles.gridTitle}>All Cats</Text>
        <View style={styles.grid}>
          {CAT_CATALOG.map((cat) => {
            const catOwned = state.cats[cat.id];
            const selected = selectedId === cat.id;
            const active = state.activeCatId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => {
                  haptics.select();
                  setSelectedId(cat.id);
                }}
                style={styles.gridItem}
              >
                <SoftCard
                  tint={selected ? cat.accentBg : colors.creamCard}
                  borderColor={selected ? colors.lavender : colors.border}
                  lipColor={selected ? colors.lavenderDark : colors.lipNeutral}
                  lipHeight={selected ? 4 : 3}
                  contentStyle={styles.gridCard}
                >
                  {active ? (
                    <View style={styles.gridBadge}>
                      <BadgePill label="ACTIVE" bg={colors.peachSoft} ink={colors.peachDark} />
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
                      mood={catOwned ? 'curious' : 'resting'}
                      size={82}
                      showShadow={false}
                    />
                  </View>

                  <Text style={styles.gridName}>{catOwned?.nickname || cat.name}</Text>
                  <Text style={styles.gridBreed}>{cat.breedLabel}</Text>

                  {catOwned ? (
                    <Text style={styles.ownedTag}>Unlocked</Text>
                  ) : (
                    <View style={styles.costPill}>
                      <FishIcon size={13} color={colors.sky} accent="#CBE8FB" />
                      <Text style={styles.costText}>{cat.unlockCost}</Text>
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
  noticeBanner: {
    backgroundColor: colors.lavenderSoft,
    borderWidth: 1.5,
    borderColor: '#D6C8ED',
    borderRadius: radii.md,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  noticeText: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
    color: colors.lavenderDark,
    textAlign: 'center',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroStage: {
    width: 136,
    height: 136,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroGlow: {
    position: 'absolute',
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  heroMeta: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  heroName: {
    fontFamily: fonts.black,
    fontSize: 24,
    color: colors.ink,
  },
  heroBreed: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.inkSoft,
  },
  heroPersonality: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    color: colors.peachDark,
    marginTop: 2,
  },
  heroFav: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.inkMuted,
  },
  heroStats: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  miniStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  miniStatText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    color: colors.inkSoft,
  },
  customBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(130, 100, 75, 0.12)',
    gap: 8,
  },
  customLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    color: colors.inkSoft,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  swatchActive: {
    borderColor: colors.ink,
    transform: [{ scale: 1.08 }],
  },
  accHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  getMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.skySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  getMoreText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    color: colors.skyDark,
  },
  accStrip: {
    gap: 8,
    paddingVertical: 2,
  },
  accChip: {
    minWidth: 66,
    height: 54,
    borderRadius: radii.md,
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  accChipActive: {
    borderColor: colors.peach,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
  },
  accNoneText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    color: colors.inkSoft,
  },
  accChipText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.inkSoft,
    marginTop: -2,
  },
  actionBtn: {
    marginTop: 6,
  },
  unlockBox: {
    marginTop: 12,
    gap: 6,
  },
  needMoreText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  gridTitle: {
    fontFamily: fonts.black,
    fontSize: 18,
    color: colors.ink,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridItem: {
    width: '48.3%',
  },
  gridCard: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  gridBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 4,
  },
  catThumb: {
    marginVertical: 2,
  },
  lockedThumb: {
    opacity: 0.72,
  },
  gridName: {
    fontFamily: fonts.extraBold,
    fontSize: 15,
    color: colors.ink,
  },
  gridBreed: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.inkMuted,
  },
  ownedTag: {
    marginTop: 6,
    fontFamily: fonts.extraBold,
    fontSize: 11,
    color: colors.sageDark,
    backgroundColor: colors.sageSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  costPill: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.skySoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  costText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    color: colors.skyDark,
  },
});
