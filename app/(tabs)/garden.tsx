import { useRouter } from 'expo-router';
import { Eye, EyeOff, Plus, Sparkles, Store } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CatIllustration } from '@/components/cat/CatIllustration';
import { GardenDecorSvg } from '@/components/garden/GardenDecor';
import { GardenScene } from '@/components/garden/GardenScene';
import { HeartIcon } from '@/components/ui/Icons';
import { SoftCard } from '@/components/ui/SoftCard';
import { BadgePill, FishPill } from '@/components/ui/StatusPills';
import { TactileButton } from '@/components/ui/TactileButton';
import { CAT_MAP, SHOP_MAP } from '@/domain/catalog';
import type { OwnedCatState } from '@/domain/types';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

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
    sendCatToGarden,
    toggleGardenItem,
    getCatVitality,
  } = useFocusCat();
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handlePet = (cat: OwnedCatState) => {
    petCat(cat.id);
    const line = PURR_LINES[Math.floor(Math.random() * PURR_LINES.length)];
    showToast(`${cat.nickname || CAT_MAP[cat.id].name} ${line}`);
  };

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
              {isNight ? 'Fireflies & sleepy purrs under the moon' : 'Tap any cat for cozy pats & hearts'}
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
        ) : (
          <View
            style={[
              styles.tipBanner,
              { backgroundColor: colors.sageSoft, borderColor: colors.border },
            ]}
          >
            <Sparkles size={15} color={isNight ? colors.sage : colors.sageDark} />
            <Text style={[styles.tipText, { color: isNight ? colors.sage : colors.sageDark }]}>
              Complete focus sessions to invite more happy cats & decorate your meadow!
            </Text>
          </View>
        )}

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
                  size={64}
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
                {cat.inGarden ? (
                  <Pressable
                    onPress={() => handlePet(cat)}
                    style={[styles.petChip, { backgroundColor: colors.blushSoft }]}
                    accessibilityRole="button"
                    accessibilityLabel={`Pet ${cat.nickname || breed.name}`}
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
                    style={[styles.petChip, { backgroundColor: colors.sageSoft }]}
                  >
                    <Text style={[styles.petChipText, { color: isNight ? colors.sage : colors.sageDark }]}>
                      Invite
                    </Text>
                  </Pressable>
                )}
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
            accessibilityRole="button"
            accessibilityLabel="Adopt another cat"
          >
            <View style={[styles.addIconCircle, { backgroundColor: colors.creamCard }]}>
              <Plus size={22} color={isNight ? colors.lavender : colors.lavenderDark} strokeWidth={2.8} />
            </View>
            <Text style={[styles.addCatText, { color: isNight ? colors.lavender : colors.lavenderDark }]}>
              More Cats
            </Text>
          </Pressable>
        </ScrollView>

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
                Buy a Yarn Ball, Cloud Cushion, or Sakura Bonsai in the Fish Shop.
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
  toast: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: radii.lg, paddingVertical: 10, paddingHorizontal: 14 },
  toastText: { flex: 1, fontFamily: fonts.bold, fontSize: 13 },
  tipBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: radii.lg, paddingVertical: 10, paddingHorizontal: 14 },
  tipText: { flex: 1, fontFamily: fonts.bold, fontSize: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  sectionTitle: { fontFamily: fonts.black, fontSize: 18 },
  catStrip: { gap: 10, paddingVertical: 2 },
  visitorCard: { width: 112 },
  visitorContent: { alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8, gap: 3 },
  visitorName: { fontFamily: fonts.extraBold, fontSize: 13 },
  affectionRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  affectionText: { fontFamily: fonts.bold, fontSize: 11 },
  petChip: { marginTop: 4, paddingHorizontal: 14, paddingVertical: 4, borderRadius: radii.pill },
  petChipText: { fontFamily: fonts.extraBold, fontSize: 11 },
  addCatCard: { width: 96, borderRadius: radii.lg, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14 },
  addIconCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  addCatText: { fontFamily: fonts.extraBold, fontSize: 12 },
  shopLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.pill },
  shopLinkText: { fontFamily: fonts.extraBold, fontSize: 12 },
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
});
