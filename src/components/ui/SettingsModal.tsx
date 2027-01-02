import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeftRight,
  Check,
  ChevronRight,
  Download,
  History,
  LayoutGrid,
  Moon,
  Palette,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { BackupModal } from '@/components/ui/BackupModal';
import { GlassBackdrop } from '@/components/ui/GlassBackdrop';
import { UpdateModal } from '@/components/ui/UpdateModal';
import { AVATAR_OPTIONS, UserAvatar } from '@/components/ui/UserAvatar';
import type { LifeModulesConfig } from '@/domain/types';
import { checkForAppUpdate, type ReleaseInfo } from '@/domain/updater';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { THEME_CATALOG } from '@/theme/themes';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';
import { playCompletionChime } from '@/utils/sound';

type SettingsTab = 'general' | 'appearance' | 'modules';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenHistory: () => void;
}

const LIFE_MODULE_ITEMS: { key: keyof Omit<LifeModulesConfig, 'enabled'>; label: string; sub: string }[] = [
  { key: 'notes', label: 'Keep Notes', sub: 'Pastel notes, checklists & labels' },
  { key: 'todos', label: 'To-Do List', sub: 'Daily tasks with Focus handoff' },
  { key: 'reminders', label: 'Reminders & Occasions', sub: 'Birthdays, anniversaries & events' },
  { key: 'habits', label: 'Habit Tracker', sub: 'Streaks & next-day fish rewards' },
  { key: 'deen', label: 'Daily Deen', sub: 'Salah, Fasting & daily reflection' },
  { key: 'finance', label: 'Finance & Split', sub: 'Cashflow, savings, IOUs & trips' },
];

export function SettingsModal({ visible, onClose, onOpenHistory }: SettingsModalProps) {
  const {
    state,
    toggleSound,
    toggleKeepScreenAwake,
    setUserName,
    setAvatarId,
    toggleLifeModule,
  } = useFocusCat();
  const { colors, isNight, themeId, setTheme, setAppearance } = useTheme();
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [backupOpen, setBackupOpen] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [updateRelease, setUpdateRelease] = useState<ReleaseInfo | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);

  const currentVersion = Constants.expoConfig?.version ?? '1.15.0';
  const isGlass = themeId === 'glass';

  const handleCheckUpdate = async () => {
    if (checkingUpdate) return;
    haptics.select();
    setCheckingUpdate(true);
    setUpdateStatus('Checking GitHub Releases…');
    const result = await checkForAppUpdate(currentVersion);
    setCheckingUpdate(false);

    if (result.status === 'update-available') {
      haptics.success();
      setUpdateRelease(result.release);
      setUpdateStatus(`Update available: v${result.release.version}`);
      setUpdateModalOpen(true);
    } else if (result.status === 'up-to-date') {
      setUpdateRelease(null);
      setUpdateStatus(`You're on the latest version (v${currentVersion})`);
    } else {
      setUpdateRelease(null);
      setUpdateStatus(
        result.reason === 'offline'
          ? "Couldn't reach GitHub — check your connection"
          : 'Unable to check releases right now',
      );
    }
  };

  const tabs: { key: SettingsTab; label: string; Icon: typeof Settings }[] = [
    { key: 'general', label: 'General', Icon: Settings },
    { key: 'appearance', label: 'Themes', Icon: Palette },
    { key: 'modules', label: 'Life Tab', Icon: LayoutGrid },
  ];

  const accentInk = isNight ? colors.peach : colors.peachDark;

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
            {
              backgroundColor: colors.cream,
              borderColor: isGlass
                ? isNight
                  ? 'rgba(255, 255, 255, 0.22)'
                  : 'rgba(255, 255, 255, 0.90)'
                : colors.borderStrong,
              overflow: 'hidden',
            },
          ]}
          onPress={() => {}}
        >
          <GlassBackdrop />
          {/* Handle bar */}
          <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.ink }]}>Settings</Text>
              <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
                Profile, themes &amp; app modules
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

          {/* Clean 3-Tab Switcher */}
          <View
            style={[
              styles.tabTrack,
              { backgroundColor: colors.creamMuted, borderColor: colors.border },
            ]}
          >
            {tabs.map(({ key, label, Icon }) => {
              const selected = activeTab === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => {
                    haptics.select();
                    setActiveTab(key);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  style={[
                    styles.tabBtn,
                    selected && {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <Icon
                    size={15}
                    color={selected ? accentInk : colors.inkMuted}
                    strokeWidth={2.4}
                  />
                  <Text
                    style={[
                      styles.tabLabel,
                      { color: selected ? colors.ink : colors.inkMuted },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {/* ================= TAB 1: GENERAL ================= */}
            {activeTab === 'general' ? (
              <>
                <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>
                  PROFILE &amp; DISPLAY PICTURE
                </Text>
                <View
                  style={[
                    styles.rowCard,
                    { backgroundColor: colors.creamCard, borderColor: colors.border },
                  ]}
                >
                  <UserAvatar avatarId={state.avatarId} userName={state.userName} size={42} />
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
                        <UserAvatar avatarId={opt.id} userName={state.userName} size={30} />
                        <Text
                          style={[
                            styles.avatarPillText,
                            { color: selected ? accentInk : colors.inkMuted },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>PREFERENCES</Text>
                <View
                  style={[
                    styles.groupCard,
                    { backgroundColor: colors.creamCard, borderColor: colors.border },
                  ]}
                >
                  {/* Sound */}
                  <View style={[styles.groupRow, { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
                    <View style={styles.rowLeft}>
                      <View
                        style={[
                          styles.rowIcon,
                          { backgroundColor: state.soundEnabled ? colors.sageSoft : colors.creamMuted },
                        ]}
                      >
                        {state.soundEnabled ? (
                          <Volume2 size={17} color={isNight ? colors.sage : colors.sageDark} strokeWidth={2.4} />
                        ) : (
                          <VolumeX size={17} color={colors.inkMuted} strokeWidth={2.4} />
                        )}
                      </View>
                      <View style={styles.rowCopy}>
                        <Text style={[styles.rowTitle, { color: colors.ink }]}>Completion Chime</Text>
                        <Text style={[styles.rowSub, { color: colors.inkMuted }]}>
                          {state.soundEnabled ? 'Soft bell when timer ends' : 'Muted'}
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
                        <Text style={[styles.miniBtnText, { color: isNight ? colors.sky : colors.skyDark }]}>
                          Test
                        </Text>
                      </Pressable>
                      <Switch
                        value={state.soundEnabled}
                        onValueChange={() => {
                          haptics.select();
                          toggleSound();
                        }}
                        trackColor={{ false: colors.borderStrong, true: colors.peach }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  </View>

                  {/* Keep Screen On */}
                  <View style={[styles.groupRow, { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
                    <View style={styles.rowLeft}>
                      <View
                        style={[
                          styles.rowIcon,
                          { backgroundColor: state.keepScreenAwake ? colors.peachSoft : colors.creamMuted },
                        ]}
                      >
                        <Smartphone
                          size={17}
                          color={state.keepScreenAwake ? accentInk : colors.inkMuted}
                          strokeWidth={2.4}
                        />
                      </View>
                      <View style={styles.rowCopy}>
                        <Text style={[styles.rowTitle, { color: colors.ink }]}>Keep Screen On</Text>
                        <Text style={[styles.rowSub, { color: colors.inkMuted }]}>
                          Stay awake while timer runs
                        </Text>
                      </View>
                    </View>
                    <Switch
                      value={state.keepScreenAwake}
                      onValueChange={() => {
                        haptics.select();
                        toggleKeepScreenAwake();
                      }}
                      trackColor={{ false: colors.borderStrong, true: colors.peach }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  {/* Session History */}
                  <Pressable
                    onPress={() => {
                      haptics.select();
                      onClose();
                      onOpenHistory();
                    }}
                    style={[styles.groupRow, { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
                  >
                    <View style={styles.rowLeft}>
                      <View style={[styles.rowIcon, { backgroundColor: colors.lavenderSoft }]}>
                        <History
                          size={17}
                          color={isNight ? colors.lavender : colors.lavenderDark}
                          strokeWidth={2.4}
                        />
                      </View>
                      <View style={styles.rowCopy}>
                        <Text style={[styles.rowTitle, { color: colors.ink }]}>Session History</Text>
                        <Text style={[styles.rowSub, { color: colors.inkMuted }]}>
                          {state.sessions.length} {state.sessions.length === 1 ? 'session' : 'sessions'} logged
                        </Text>
                      </View>
                    </View>
                    <ChevronRight size={19} color={colors.inkMuted} />
                  </Pressable>

                  {/* Phone-to-Phone Backup & Restore */}
                  <Pressable
                    onPress={() => {
                      haptics.select();
                      setBackupOpen(true);
                    }}
                    style={[
                      styles.groupRow,
                      { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
                    ]}
                  >
                    <View style={styles.rowLeft}>
                      <View style={[styles.rowIcon, { backgroundColor: colors.skySoft }]}>
                        <ArrowLeftRight
                          size={17}
                          color={isNight ? colors.sky : colors.skyDark}
                          strokeWidth={2.4}
                        />
                      </View>
                      <View style={styles.rowCopy}>
                        <Text style={[styles.rowTitle, { color: colors.ink }]}>
                          Transfer / Backup Data
                        </Text>
                        <Text style={[styles.rowSub, { color: colors.inkMuted }]}>
                          Move all data to a new phone (offline)
                        </Text>
                      </View>
                    </View>
                    <ChevronRight size={19} color={colors.inkMuted} />
                  </Pressable>

                  {/* Check for Updates */}
                  <Pressable
                    onPress={() => {
                      if (updateRelease) {
                        haptics.select();
                        setUpdateModalOpen(true);
                      } else {
                        void handleCheckUpdate();
                      }
                    }}
                    style={styles.groupRow}
                  >
                    <View style={styles.rowLeft}>
                      <View
                        style={[
                          styles.rowIcon,
                          {
                            backgroundColor: updateRelease
                              ? colors.peachSoft
                              : colors.honeySoft,
                          },
                        ]}
                      >
                        {checkingUpdate ? (
                          <ActivityIndicator
                            size="small"
                            color={isNight ? colors.honey : colors.honeyDark}
                          />
                        ) : (
                          <Download
                            size={17}
                            color={
                              updateRelease
                                ? accentInk
                                : isNight
                                  ? colors.honey
                                  : colors.honeyDark
                            }
                            strokeWidth={2.4}
                          />
                        )}
                      </View>
                      <View style={styles.rowCopy}>
                        <Text style={[styles.rowTitle, { color: colors.ink }]}>
                          Check for Updates
                        </Text>
                        <Text
                          style={[
                            styles.rowSub,
                            {
                              color: updateRelease
                                ? accentInk
                                : colors.inkMuted,
                            },
                          ]}
                        >
                          {updateStatus ?? `Installed: v${currentVersion} • GitHub Releases`}
                        </Text>
                      </View>
                    </View>
                    <ChevronRight size={19} color={colors.inkMuted} />
                  </Pressable>
                </View>

                {/* Privacy card */}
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
                      No servers, no login, no tracking. Your data stays on this phone — update checks only read public release info.
                    </Text>
                  </View>
                </View>
              </>
            ) : null}

            {/* ================= TAB 2: APPEARANCE & THEMES ================= */}
            {activeTab === 'appearance' ? (
              <>
                <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>MODE</Text>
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
                      Day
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
                      Night
                    </Text>
                  </Pressable>
                </View>

                <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>
                  THEMES ({THEME_CATALOG.length})
                </Text>
                <View style={styles.themeList}>
                  {THEME_CATALOG.map((theme) => {
                    const selected = theme.id === themeId;
                    const p = isNight ? theme.night : theme.day;
                    const isGlassTheme = theme.id === 'glass';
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
                        style={[
                          styles.themeRow,
                          {
                            backgroundColor: p.creamCard,
                            borderColor: selected ? p.peach : colors.border,
                            borderWidth: selected ? 2 : 1.5,
                          },
                        ]}
                      >
                        {isGlassTheme ? (
                          <LinearGradient
                            colors={['#38BDF8', '#6366F1', '#14B8A6']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={[styles.themeSwatch, { borderColor: 'rgba(255,255,255,0.85)' }]}
                          >
                            <View
                              style={{
                                width: 28,
                                height: 22,
                                borderRadius: 8,
                                backgroundColor: 'rgba(255,255,255,0.32)',
                                borderWidth: 1,
                                borderColor: 'rgba(255,255,255,0.85)',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Sparkles size={13} color="#FFFFFF" strokeWidth={2.5} />
                            </View>
                          </LinearGradient>
                        ) : (
                          <View
                            style={[
                              styles.themeSwatch,
                              {
                                backgroundColor: p.cream,
                                borderColor: p.borderStrong,
                              },
                            ]}
                          >
                            <View style={[styles.swatchDot, { backgroundColor: p.peach }]} />
                            <View style={[styles.swatchMini, { backgroundColor: p.sage }]} />
                          </View>
                        )}

                        <View style={styles.rowCopy}>
                          <View style={styles.nameRow}>
                            <Text style={[styles.themeName, { color: p.ink }]}>
                              {theme.name}
                            </Text>
                            {theme.id === 'warm-oat' ? (
                              <Text
                                style={[
                                  styles.tagPill,
                                  { backgroundColor: p.peachSoft, color: p.peachDark },
                                ]}
                              >
                                DEFAULT
                              </Text>
                            ) : null}
                            {isGlassTheme ? (
                              <Text
                                style={[
                                  styles.tagPill,
                                  { backgroundColor: p.peachSoft, color: isNight ? p.peach : p.peachDark },
                                ]}
                              >
                                NEW
                              </Text>
                            ) : null}
                          </View>
                          <Text style={[styles.themeSub, { color: p.inkMuted }]}>
                            {theme.subtitle}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.checkCircle,
                            {
                              backgroundColor: selected ? p.peach : 'transparent',
                              borderColor: selected ? p.peach : colors.borderStrong,
                            },
                          ]}
                        >
                          {selected ? (
                            <Check size={13} color="#FFFFFF" strokeWidth={3.2} />
                          ) : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}

            {/* ================= TAB 3: LIFE TAB & MODULES ================= */}
            {activeTab === 'modules' ? (
              <>
                <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>
                  MASTER SWITCH
                </Text>
                <View
                  style={[
                    styles.groupCard,
                    { backgroundColor: colors.creamCard, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.groupRow}>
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
                          color={state.lifeModules.enabled ? accentInk : colors.inkMuted}
                          strokeWidth={2.4}
                        />
                      </View>
                      <View style={styles.rowCopy}>
                        <Text style={[styles.rowTitle, { color: colors.ink }]}>
                          Show Life Tab
                        </Text>
                        <Text style={[styles.rowSub, { color: colors.inkMuted }]}>
                          {state.lifeModules.enabled
                            ? 'Shown in bottom bar • data is never deleted'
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
                </View>

                {state.lifeModules.enabled ? (
                  <>
                    <Text style={[styles.sectionLabel, { color: colors.inkMuted }]}>
                      INDIVIDUAL MODULES
                    </Text>
                    <View
                      style={[
                        styles.groupCard,
                        { backgroundColor: colors.creamCard, borderColor: colors.border },
                      ]}
                    >
                      {LIFE_MODULE_ITEMS.map((mod, idx) => (
                        <View
                          key={mod.key}
                          style={[
                            styles.groupRow,
                            idx < LIFE_MODULE_ITEMS.length - 1 && {
                              borderBottomWidth: StyleSheet.hairlineWidth,
                              borderBottomColor: colors.border,
                            },
                          ]}
                        >
                          <View style={styles.rowCopy}>
                            <Text style={[styles.rowTitle, { color: colors.ink }]}>
                              {mod.label}
                            </Text>
                            <Text style={[styles.rowSub, { color: colors.inkMuted }]}>
                              {mod.sub}
                            </Text>
                          </View>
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
                  </>
                ) : null}
              </>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
      <BackupModal visible={backupOpen} onClose={() => setBackupOpen(false)} />
      <UpdateModal
        visible={updateModalOpen}
        currentVersion={currentVersion}
        release={updateRelease}
        onClose={() => setUpdateModalOpen(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 14, 20, 0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '76%',
    borderTopLeftRadius: radii.xl + 4,
    borderTopRightRadius: radii.xl + 4,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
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
  tabTrack: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    padding: 4,
    gap: 4,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
  body: { gap: 10, paddingBottom: 18 },
  sectionLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
    letterSpacing: 0.8,
    marginTop: 6,
    marginLeft: 2,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 12,
    gap: 10,
  },
  groupCard: {
    borderRadius: radii.lg,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 13,
    gap: 10,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCopy: { flex: 1 },
  rowTitle: { fontFamily: fonts.extraBold, fontSize: 14 },
  rowSub: { fontFamily: fonts.semiBold, fontSize: 11.5, marginTop: 1 },
  soundActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  miniBtnText: { fontFamily: fonts.extraBold, fontSize: 12 },
  nameInput: {
    flex: 1,
    fontFamily: fonts.extraBold,
    fontSize: 14.5,
    paddingVertical: 4,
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
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 12,
    gap: 10,
    marginTop: 6,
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
    paddingVertical: 11,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  modeLabel: { fontFamily: fonts.extraBold, fontSize: 14 },
  themeList: { gap: 10 },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.lg,
    padding: 12,
  },
  themeSwatch: {
    width: 54,
    height: 44,
    borderRadius: 13,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  swatchDot: { width: 18, height: 18, borderRadius: 9 },
  swatchMini: { width: 11, height: 11, borderRadius: 6 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  themeName: { fontFamily: fonts.black, fontSize: 15 },
  tagPill: {
    fontFamily: fonts.extraBold,
    fontSize: 9,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  themeSub: { fontFamily: fonts.semiBold, fontSize: 11.5, marginTop: 1 },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
