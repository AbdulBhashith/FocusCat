import { Clock, Trash2, X } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CatIllustration } from '@/components/cat/CatIllustration';
import { FishIcon } from '@/components/ui/Icons';
import { SoftCard } from '@/components/ui/SoftCard';
import { BadgePill } from '@/components/ui/StatusPills';
import { CAT_MAP } from '@/domain/catalog';
import { getLocalDayKey } from '@/domain/economy';
import type { FocusSessionRecord } from '@/domain/types';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface SessionLogModalProps {
  visible: boolean;
  onClose: () => void;
}

function formatTimeOfDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDurationLabel(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  return `${mins}m`;
}

function formatDayHeading(dayKey: string): string {
  const today = getLocalDayKey(new Date());
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = getLocalDayKey(y);
  if (dayKey === today) return 'Today';
  if (dayKey === yesterday) return 'Yesterday';
  const [yr, mo, dy] = dayKey.split('-').map(Number);
  const dt = new Date(yr, (mo || 1) - 1, dy || 1);
  return dt.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

export function SessionLogModal({ visible, onClose }: SessionLogModalProps) {
  const { state, deleteSession, clearSessions } = useFocusCat();
  const { colors, isNight } = useTheme();

  const handleDeleteSession = (session: FocusSessionRecord) => {
    haptics.warning();
    Alert.alert(
      'Delete Session?',
      `Remove "${session.taskName}" (${formatDurationLabel(session.durationSeconds)}) from your history and focus stats?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteSession(session.id);
            haptics.tap();
          },
        },
      ],
    );
  };

  const handleClearAll = () => {
    haptics.warning();
    Alert.alert(
      'Clear All Session Logs?',
      'Remove all saved focus session logs and reset session/minute totals? Your earned fish and cats will stay safe.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => {
            clearSessions();
            haptics.tap();
          },
        },
      ],
    );
  };

  const grouped = useMemo(() => {
    const map = new Map<string, FocusSessionRecord[]>();
    for (const s of state.sessions) {
      const list = map.get(s.dayKey) ?? [];
      list.push(s);
      map.set(s.dayKey, list);
    }
    return Array.from(map.entries());
  }, [state.sessions]);

  const totalMinutes = Math.round(state.totalFocusSeconds / 60);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.cream }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View>
            <Text style={[styles.title, { color: colors.ink }]}>Session Log</Text>
            <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
              Every focus sprint you completed
            </Text>
          </View>
          <View style={styles.headerActions}>
            {state.sessions.length > 0 ? (
              <Pressable
                onPress={handleClearAll}
                accessibilityRole="button"
                accessibilityLabel="Clear all session logs"
                style={[
                  styles.clearAllBtn,
                  { backgroundColor: colors.creamMuted, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.clearAllText, { color: colors.inkSoft }]}>Clear All</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => {
                haptics.tap();
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel="Close session log"
              style={[
                styles.closeBtn,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
            >
              <X size={20} color={colors.inkSoft} strokeWidth={2.5} />
            </Pressable>
          </View>
        </View>

        {/* Lifetime Summary Strip */}
        <View style={styles.summaryRow}>
          <SoftCard style={styles.statCard} contentStyle={styles.statContent} lipHeight={3}>
            <Text style={[styles.statVal, { color: colors.ink }]}>{state.totalSessions}</Text>
            <Text style={[styles.statLbl, { color: colors.inkMuted }]}>Sessions</Text>
          </SoftCard>
          <SoftCard style={styles.statCard} contentStyle={styles.statContent} lipHeight={3}>
            <Text style={[styles.statVal, { color: colors.ink }]}>{totalMinutes}m</Text>
            <Text style={[styles.statLbl, { color: colors.inkMuted }]}>Total Focus</Text>
          </SoftCard>
          <SoftCard style={styles.statCard} contentStyle={styles.statContent} lipHeight={3}>
            <Text style={[styles.statVal, { color: isNight ? '#A9D6FA' : colors.skyDark }]}>
              {state.bestStreak}d
            </Text>
            <Text style={[styles.statLbl, { color: colors.inkMuted }]}>Best Streak</Text>
          </SoftCard>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {grouped.length === 0 ? (
            <SoftCard contentStyle={styles.emptyCard} lipHeight={3}>
              <Clock size={36} color={colors.inkMuted} strokeWidth={2} />
              <Text style={[styles.emptyTitle, { color: colors.ink }]}>No sessions yet</Text>
              <Text style={[styles.emptySub, { color: colors.inkMuted }]}>
                Finish your first focus timer and your named sessions will appear right here.
              </Text>
            </SoftCard>
          ) : (
            grouped.map(([dayKey, sessions]) => (
              <View key={dayKey} style={styles.dayGroup}>
                <Text style={[styles.dayHeading, { color: colors.inkSoft }]}>
                  {formatDayHeading(dayKey)}
                </Text>
                <View style={styles.dayList}>
                  {sessions.map((session) => {
                    const breed = CAT_MAP[session.catId] ?? CAT_MAP.mochi;
                    const catState = state.cats[session.catId];
                    const isBreak = session.mode === 'break';
                    const totalFish = session.fishEarned + session.bonusFish;
                    return (
                      <SoftCard
                        key={session.id}
                        contentStyle={styles.rowContent}
                        lipHeight={3}
                        radius={radii.lg}
                      >
                        <View
                          style={[
                            styles.catBadge,
                            { backgroundColor: isNight ? colors.creamMuted : breed.accentBg },
                          ]}
                        >
                          <CatIllustration
                            catId={breed.id}
                            accessoryId={catState?.accessoryId ?? null}
                            collarColorId={catState?.collarColorId ?? 'peach'}
                            mood="happy"
                            size={44}
                            showShadow={false}
                          />
                        </View>

                        <View style={styles.rowInfo}>
                          <Text style={[styles.taskName, { color: colors.ink }]} numberOfLines={1}>
                            {session.taskName}
                          </Text>
                          <View style={styles.metaRow}>
                            <BadgePill
                              label={isBreak ? 'BREAK' : 'FOCUS'}
                              bg={isBreak ? colors.sageSoft : colors.peachSoft}
                              ink={
                                isBreak
                                  ? isNight
                                    ? colors.sage
                                    : colors.sageDark
                                  : isNight
                                    ? colors.peach
                                    : colors.peachDark
                              }
                            />
                            <Text style={[styles.metaText, { color: colors.inkMuted }]}>
                              {formatDurationLabel(session.durationSeconds)} • {formatTimeOfDay(session.completedAt)}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.rowRight}>
                          <View style={[styles.fishTag, { backgroundColor: colors.skySoft }]}>
                            <FishIcon size={14} color={colors.sky} accent="#CBE8FB" />
                            <Text
                              style={[
                                styles.fishText,
                                { color: isNight ? '#A9D6FA' : colors.skyDark },
                              ]}
                            >
                              +{totalFish}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => handleDeleteSession(session)}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel={`Delete session ${session.taskName}`}
                            style={[
                              styles.deleteBtn,
                              { backgroundColor: colors.creamMuted, borderColor: colors.border },
                            ]}
                          >
                            <Trash2 size={14} color={colors.inkMuted} strokeWidth={2.3} />
                          </Pressable>
                        </View>
                      </SoftCard>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1.5,
  },
  title: { fontFamily: fonts.black, fontSize: 24 },
  subtitle: { fontFamily: fonts.semiBold, fontSize: 12 },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  statCard: { flex: 1 },
  statContent: { alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6 },
  statVal: { fontFamily: fonts.black, fontSize: 20, fontVariant: ['tabular-nums'] },
  statLbl: { fontFamily: fonts.bold, fontSize: 11 },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    gap: 16,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    gap: 8,
  },
  emptyTitle: { fontFamily: fonts.black, fontSize: 17 },
  emptySub: { fontFamily: fonts.semiBold, fontSize: 13, textAlign: 'center', lineHeight: 18 },
  dayGroup: { gap: 8 },
  dayHeading: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginLeft: 2,
  },
  dayList: { gap: 9 },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  catBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInfo: { flex: 1, gap: 4 },
  taskName: { fontFamily: fonts.extraBold, fontSize: 15 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { fontFamily: fonts.bold, fontSize: 11 },
  fishTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  fishText: { fontFamily: fonts.extraBold, fontSize: 12, fontVariant: ['tabular-nums'] },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  clearAllBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.2,
  },
  clearAllText: { fontFamily: fonts.extraBold, fontSize: 11.5 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  deleteBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
