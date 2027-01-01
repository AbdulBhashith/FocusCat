import { Check, ChevronRight, History, LayoutGrid, Moon, ShieldCheck, Smartphone, Sun, Volume2, VolumeX, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { AVATAR_OPTIONS, UserAvatar } from '@/components/ui/UserAvatar';
import type { LifeModulesConfig } from '@/domain/types';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { THEME_CATALOG } from '@/theme/themes';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';
import { playCompletionChime } from '@/utils/sound';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenHistory: () => void;
}

export function SettingsModal({ visible, onClose, onOpenHistory }: SettingsModalProps) {
  const { state, toggleSound, toggleKeepScreenAwake, setUserName, setAvatarId, toggleLifeModule } = useFocusCat();
  const { colors, isNight, themeId, setTheme, setAppearance } = useTheme();

  const lifeModuleItems: { key: keyof Omit<LifeModulesConfig, 'enabled'>; label: string }[] = [
    { key: 'notes', label: 'Keep Notes' },
    { key: 'todos', label: 'To-Do List' },
    { key: 'reminders', label: 'Reminders & Occasions' },
    { key: 'habits', label: 'Habit Tracker' },
    { key: 'deen', label: 'Daily Deen (Salah, Fasting & Verse)' },
    { key: 'finance', label: 'Finance & Split' },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            { backgroundColor: colors.cream, borderColor: colors.borderStrong },
          ]}
          onPress={() => {}}
        >
          {/* Handle bar */}
          <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.ink }]}>Settings & Themes</Text>
              <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
                Appearance, sound & session history
              </Text>
            </View>
            <Pressable
              onPress={() => {
                haptics.tap();
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel="Close settings"
              style={[
                styles.closeBtn,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
            >
              <X size={18} color={colors.inkSoft} strokeWidth={2.6} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {/* Profile Name & Display Picture */}
            <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>YOUR PROFILE &amp; AVATAR</Text>
            <View
              style={[
                styles.rowCard,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
            >
              <UserAvatar avatarId={state.avatarId} userName={state.userName} size={40} />
              <TextInput
                value={state.userName}
                onChangeText={setUserName}
                placeholder="What should your cat call you?"
                placeholderTextColor={colors.inkMuted}
                maxLength={24}
                style={[styles.nameInput, { color: colors.ink }]}
                accessibilityLabel="Your display name"
              />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.avatarStrip}
            >
              {AVATAR_OPTIONS.map((opt) => {
                const selected = opt.id === state.avatarId;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      haptics.select();
                      setAvatarId(opt.id);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[
                      styles.avatarPill,
                      {
                        backgroundColor: selected ? colors.peachSoft : colors.creamCard,
                        borderColor: selected ? colors.peach : colors.border,
                      },
                    ]}
                  >
                    <UserAvatar avatarId={opt.id} userName={state.userName} size={32} />
                    <Text
                      style={[
                        styles.avatarPillText,
                        { color: selected ? (isNight ? colors.peach : colors.peachDark) : colors.inkMuted },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Appearance */}
            <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>APPEARANCE</Text>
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
                  style={[styles.modeLabel, { color: !isNight ? colors.ink : colors.inkMuted }]}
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
                  style={[styles.modeLabel, { color: isNight ? colors.ink : colors.inkMuted }]}
                >
                  Night Mode
                </Text>
              </Pressable>
            </View>

            {/* Themes */}
            <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>COZY THEME</Text>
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
                            borderColor: selected ? previewPalette.peach : colors.border,
                          },
                        ]}
                      >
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
                            style={[styles.swatchDot, { backgroundColor: theme.swatchPrimary }]}
                          />
                          <View
                            style={[styles.swatchMini, { backgroundColor: previewPalette.sage }]}
                          />
                          <View
                            style={[styles.swatchMini, { backgroundColor: previewPalette.sky }]}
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

            {/* Sound */}
            <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>SOUND & ALERTS</Text>
            <View
              style={[
                styles.rowCard,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
            >
              <View style={styles.rowLeft}>
                <View
                  style={[
                    styles.rowIcon,
                    { backgroundColor: state.soundEnabled ? colors.sageSoft : colors.creamMuted },
                  ]}
                >
                  {state.soundEnabled ? (
                    <Volume2
                      size={18}
                      color={isNight ? colors.sage : colors.sageDark}
                      strokeWidth={2.4}
                    />
                  ) : (
                    <VolumeX size={18} color={colors.inkMuted} strokeWidth={2.4} />
                  )}
                </View>
                <View style={styles.rowCopy}>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>Completion Chime</Text>
                  <Text style={[styles.rowSub, { color: colors.inkMuted }]}>
                    {state.soundEnabled ? 'Plays a soft bell when finished' : 'Muted'}
                  </Text>
                </View>
              </View>

              <View style={styles.soundActions}>
                <Pressable
                  onPress={() => {
                    haptics.tap();
                    void playCompletionChime();
                  }}
                  style={[styles.miniBtn, { backgroundColor: colors.skySoft }]}
                >
                  <Text style={[styles.miniBtnText, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
                    Test
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    haptics.select();
                    toggleSound();
                  }}
                  style={[
                    styles.miniBtn,
                    {
                      backgroundColor: state.soundEnabled ? colors.sageSoft : colors.creamMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.miniBtnText,
                      {
                        color: state.soundEnabled
                          ? isNight
                            ? colors.sage
                            : colors.sageDark
                          : colors.inkMuted,
                      },
                    ]}
                  >
                    {state.soundEnabled ? 'On' : 'Off'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Keep Screen On toggle */}
            <Pressable
              onPress={() => {
                haptics.select();
                toggleKeepScreenAwake();
              }}
              style={[
                styles.rowCard,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
              accessibilityRole="switch"
              accessibilityState={{ checked: state.keepScreenAwake }}
              accessibilityLabel="Keep screen on during focus session"
            >
              <View style={styles.rowLeft}>
                <View
                  style={[
                    styles.rowIcon,
                    { backgroundColor: state.keepScreenAwake ? colors.peachSoft : colors.creamMuted },
                  ]}
                >
                  <Smartphone
                    size={18}
                    color={state.keepScreenAwake ? (isNight ? colors.peach : colors.peachDark) : colors.inkMuted}
                    strokeWidth={2.4}
                  />
                </View>
                <View style={styles.rowCopy}>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>Keep Screen On</Text>
                  <Text style={[styles.rowSub, { color: colors.inkMuted }]}>
                    {state.keepScreenAwake ? 'Screen stays awake while timer runs' : 'Screen can sleep normally'}
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.miniBtn,
                  { backgroundColor: state.keepScreenAwake ? colors.peachSoft : colors.creamMuted },
                ]}
              >
                <Text
                  style={[
                    styles.miniBtnText,
                    { color: state.keepScreenAwake ? (isNight ? colors.peach : colors.peachDark) : colors.inkMuted },
                  ]}
                >
                  {state.keepScreenAwake ? 'On' : 'Off'}
                </Text>
              </View>
            </Pressable>

            {/* Session Log shortcut */}
            <Pressable
              onPress={() => {
                haptics.select();
                onClose();
                onOpenHistory();
              }}
              style={[
                styles.rowCard,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.rowIcon, { backgroundColor: colors.peachSoft }]}>
                  <History
                    size={18}
                    color={isNight ? colors.peach : colors.peachDark}
                    strokeWidth={2.4}
                  />
                </View>
                <View style={styles.rowCopy}>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>Session History</Text>
                  <Text style={[styles.rowSub, { color: colors.inkMuted }]}>
                    {state.sessions.length}{' '}
                    {state.sessions.length === 1 ? 'session' : 'sessions'} logged
                  </Text>
                </View>
              </View>
              <ChevronRight size={20} color={colors.inkMuted} />
            </Pressable>

            {/* Life Tab & Modules Toggles */}
            <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>LIFE TAB &amp; MODULES</Text>
            <View
              style={[
                styles.moduleCard,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
            >
              <View style={styles.moduleMasterRow}>
                <View style={styles.rowLeft}>
                  <View
                    style={[
                      styles.rowIcon,
                      {
                        backgroundColor: state.lifeModules.enabled
                          ? colors.peachSoft
                          : colors.creamMuted,
                      },
                    ]}
                  >
                    <LayoutGrid
                      size={18}
                      color={
                        state.lifeModules.enabled
                          ? isNight
                            ? colors.peach
                            : colors.peachDark
                          : colors.inkMuted
                      }
                      strokeWidth={2.4}
                    />
                  </View>
                  <View style={styles.rowCopy}>
                    <Text style={[styles.rowTitle, { color: colors.ink }]}>Show Life Tab</Text>
                    <Text style={[styles.rowSub, { color: colors.inkMuted }]}>
                      {state.lifeModules.enabled
                        ? 'Visible in bottom tab bar (data never deleted)'
                        : 'Hidden — pure Focus & Cats mode'}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={state.lifeModules.enabled}
                  onValueChange={() => {
                    haptics.select();
                    toggleLifeModule('enabled');
                  }}
                  trackColor={{ false: colors.borderStrong, true: colors.peach }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {state.lifeModules.enabled ? (
                <View style={[styles.moduleList, { borderTopColor: colors.border }]}>
                  {lifeModuleItems.map((mod, idx) => (
                    <View
                      key={mod.key}
                      style={[
                        styles.moduleRow,
                        idx < lifeModuleItems.length - 1 && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.moduleLabel, { color: colors.inkSoft }]}>
                        {mod.label}
                      </Text>
                      <Switch
                        value={state.lifeModules[mod.key]}
                        onValueChange={() => {
                          haptics.select();
                          toggleLifeModule(mod.key);
                        }}
                        trackColor={{ false: colors.borderStrong, true: colors.peach }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  ))}
                </View>
              ) : null}
            </View>

            {/* 100% Offline Privacy Guarantee */}
            <View
              style={[
                styles.privacyCard,
                {
                  backgroundColor: colors.sageSoft,
                  borderColor: isNight ? colors.borderStrong : colors.sage,
                },
              ]}
            >
              <ShieldCheck
                size={18}
                color={isNight ? colors.sage : colors.sageDark}
                strokeWidth={2.4}
              />
              <View style={styles.rowCopy}>
                <Text
                  style={[
                    styles.rowTitle,
                    { color: isNight ? colors.sage : colors.sageDark },
                  ]}
                >
                  100% Offline &amp; On-Device
                </Text>
                <Text style={[styles.rowSub, { color: colors.inkSoft }]}>
                  No servers, no login, no tracking. All your data stays strictly inside this phone.
                </Text>
              </View>
            </View>
          </ScrollView>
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
  },
  sheet: {
    maxHeight: '86%',
    borderTopLeftRadius: radii.xl + 4,
    borderTopRightRadius: radii.xl + 4,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: { fontFamily: fonts.black, fontSize: 22 },
  subtitle: { fontFamily: fonts.semiBold, fontSize: 12 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { gap: 10, paddingBottom: 12 },
  sectionLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.8,
    marginTop: 4,
    marginLeft: 2,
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
  modeLabel: { fontFamily: fonts.extraBold, fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cardWrap: { width: '48.3%' },
  cardOuter: { borderRadius: radii.lg, paddingBottom: 4 },
  cardInner: { borderRadius: radii.lg, borderWidth: 1.5, padding: 10, gap: 5 },
  swatchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  swatchDot: { width: 20, height: 20, borderRadius: 10 },
  swatchMini: { width: 13, height: 13, borderRadius: 7 },
  checkBadge: {
    marginLeft: 'auto',
    width: 19,
    height: 19,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  themeName: { fontFamily: fonts.black, fontSize: 14 },
  defaultTag: {
    fontFamily: fonts.extraBold,
    fontSize: 9,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  themeSub: { fontFamily: fonts.semiBold, fontSize: 11, lineHeight: 14 },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 12,
    gap: 10,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCopy: { flex: 1 },
  rowTitle: { fontFamily: fonts.extraBold, fontSize: 14 },
  rowSub: { fontFamily: fonts.semiBold, fontSize: 11 },
  soundActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  miniBtnText: { fontFamily: fonts.extraBold, fontSize: 12 },
  nameInput: {
    flex: 1,
    fontFamily: fonts.extraBold,
    fontSize: 14,
    paddingVertical: 4,
  },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 12,
    gap: 10,
    marginTop: 4,
  },
  avatarStrip: { gap: 8, paddingVertical: 2 },
  avatarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  avatarPillText: { fontFamily: fonts.extraBold, fontSize: 11.5 },
  moduleCard: {
    borderRadius: radii.lg,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  moduleMasterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    gap: 10,
  },
  moduleList: {
    borderTopWidth: 1,
    paddingHorizontal: 14,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  moduleLabel: {
    fontFamily: fonts.bold,
    fontSize: 13,
    flex: 1,
    paddingRight: 8,
  },
});
