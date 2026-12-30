import { Check, Moon, Sun, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/store/FocusCatContext';
import { THEME_CATALOG } from '@/theme/themes';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface ThemePickerModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ThemePickerModal({ visible, onClose }: ThemePickerModalProps) {
  const { colors, isNight, themeId, setTheme, setAppearance } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.cream,
              borderColor: colors.borderStrong,
            },
          ]}
          onPress={() => {}}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.ink }]}>Cozy Themes</Text>
              <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
                Pick your mood and day or night sky
              </Text>
            </View>
            <Pressable
              onPress={() => {
                haptics.tap();
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel="Close theme picker"
              style={[
                styles.closeBtn,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
            >
              <X size={18} color={colors.inkSoft} strokeWidth={2.6} />
            </Pressable>
          </View>

          {/* Day / Night Mode Segmented Toggle */}
          <View
            style={[
              styles.modeSwitch,
              { backgroundColor: colors.creamMuted, borderColor: colors.border },
            ]}
          >
            <Pressable
              onPress={() => {
                haptics.select();
                setAppearance('day');
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: !isNight }}
              style={[
                styles.modeBtn,
                !isNight && {
                  backgroundColor: colors.creamCard,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <Sun
                size={17}
                color={!isNight ? colors.honeyDark : colors.inkMuted}
                strokeWidth={2.5}
              />
              <Text
                style={[
                  styles.modeLabel,
                  { color: !isNight ? colors.ink : colors.inkMuted },
                ]}
              >
                Day Mode
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                haptics.select();
                setAppearance('night');
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isNight }}
              style={[
                styles.modeBtn,
                isNight && {
                  backgroundColor: colors.creamCard,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <Moon
                size={16}
                color={isNight ? colors.honey : colors.inkMuted}
                strokeWidth={2.5}
              />
              <Text
                style={[
                  styles.modeLabel,
                  { color: isNight ? colors.ink : colors.inkMuted },
                ]}
              >
                Night Mode
              </Text>
            </Pressable>
          </View>

          {/* Theme Grid */}
          <View style={styles.grid}>
            {THEME_CATALOG.map((theme) => {
              const selected = theme.id === themeId;
              const previewPalette = isNight ? theme.night : theme.day;
              return (
                <Pressable
                  key={theme.id}
                  onPress={() => {
                    haptics.select();
                    setTheme(theme.id);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${theme.name} theme`}
                  style={styles.cardWrap}
                >
                  <View
                    style={[
                      styles.cardOuter,
                      {
                        backgroundColor: selected
                          ? previewPalette.peachDark
                          : colors.lipNeutral,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.cardInner,
                        {
                          backgroundColor: previewPalette.creamCard,
                          borderColor: selected
                            ? previewPalette.peach
                            : colors.border,
                        },
                      ]}
                    >
                      {/* Split day/night + accent swatch */}
                      <View
                        style={[
                          styles.swatchBar,
                          {
                            backgroundColor: previewPalette.cream,
                            borderColor: previewPalette.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.swatchDot,
                            { backgroundColor: theme.swatchPrimary },
                          ]}
                        />
                        <View
                          style={[
                            styles.swatchMini,
                            { backgroundColor: previewPalette.sage },
                          ]}
                        />
                        <View
                          style={[
                            styles.swatchMini,
                            { backgroundColor: previewPalette.sky },
                          ]}
                        />
                        {selected ? (
                          <View
                            style={[
                              styles.checkBadge,
                              { backgroundColor: previewPalette.peach },
                            ]}
                          >
                            <Check size={12} color="#FFFFFF" strokeWidth={3.2} />
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.nameRow}>
                        <Text style={[styles.themeName, { color: previewPalette.ink }]}>
                          {theme.name}
                        </Text>
                        {theme.id === 'warm-oat' ? (
                          <Text
                            style={[
                              styles.defaultTag,
                              {
                                backgroundColor: previewPalette.peachSoft,
                                color: previewPalette.peachDark,
                              },
                            ]}
                          >
                            DEFAULT
                          </Text>
                        ) : null}
                      </View>
                      <Text
                        style={[styles.themeSub, { color: previewPalette.inkMuted }]}
                        numberOfLines={2}
                      >
                        {theme.subtitle}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 13, 10, 0.48)',
    justifyContent: 'flex-end',
    padding: 14,
    paddingBottom: 24,
  },
  sheet: {
    borderRadius: radii.xl,
    borderWidth: 1.5,
    padding: 18,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    fontFamily: fonts.black,
    fontSize: 22,
  },
  subtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  modeLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  cardWrap: {
    width: '48.3%',
  },
  cardOuter: {
    borderRadius: radii.lg,
    paddingBottom: 4,
  },
  cardInner: {
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 11,
    gap: 6,
  },
  swatchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 9,
  },
  swatchDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  swatchMini: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  checkBadge: {
    marginLeft: 'auto',
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  themeName: {
    fontFamily: fonts.black,
    fontSize: 15,
  },
  defaultTag: {
    fontFamily: fonts.extraBold,
    fontSize: 9,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  themeSub: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    lineHeight: 14,
  },
});
