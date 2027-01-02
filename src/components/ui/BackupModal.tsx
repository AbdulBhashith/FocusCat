import Constants from 'expo-constants';
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2, ShieldCheck, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { TactileButton } from '@/components/ui/TactileButton';
import { buildBackupJson, parseBackupJson } from '@/domain/backup';
import { useFocusCat, useTheme } from '@/store/FocusCatContext';
import { deserializeLifeState, useLife } from '@/store/LifeContext';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface BackupModalProps {
  visible: boolean;
  onClose: () => void;
}

export function BackupModal({ visible, onClose }: BackupModalProps) {
  const { state: focusState, importFocusState } = useFocusCat();
  const { state: lifeState, importLifeState } = useLife();
  const { colors, isNight } = useTheme();

  const [mode, setMode] = useState<'export' | 'import'>('export');
  const [pasteInput, setPasteInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const appVersion = Constants.expoConfig?.version ?? '1.15.0';

  const parsedPreview = useMemo(() => {
    if (!pasteInput.trim()) return null;
    return parseBackupJson(pasteInput, deserializeLifeState);
  }, [pasteInput]);

  const handleExport = async () => {
    haptics.tap();
    try {
      const json = buildBackupJson(focusState, lifeState, appVersion);
      await Share.share({
        title: `FocusCat Backup v${appVersion}`,
        message: json,
      });
      setFeedback('Backup ready to share! Save it to WhatsApp, Notes, Files, or Drive.');
      haptics.success();
    } catch {
      // Dismissed
    }
  };

  const handleRestore = () => {
    if (!parsedPreview || !parsedPreview.ok) {
      haptics.warning();
      return;
    }

    const s = parsedPreview.summary;
    Alert.alert(
      'Restore This Backup?',
      `Replace data on this phone with:\n• ${s.sessionsCount} focus sessions (${s.fish} fish, ${s.unlockedCatsCount} cats)\n• ${s.notesCount} notes, ${s.todosCount} to-dos, ${s.remindersCount} reminders\n• ${s.habitsCount} habits\n• ${s.transactionsCount} finance entries, ${s.savingsGoalsCount} savings goals, ${s.debtsCount} IOUs, ${s.tripsCount} trips`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore All Data',
          onPress: () => {
            importFocusState(parsedPreview.state);
            importLifeState(parsedPreview.lifeState);
            setPasteInput('');
            setFeedback('All data restored cleanly on this phone!');
            haptics.success();
          },
        },
      ],
    );
  };

  const accentInk = isNight ? colors.peach : colors.peachDark;
  const sageInk = isNight ? colors.sage : colors.sageDark;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.cream, borderColor: colors.borderStrong },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />

          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.ink }]}>Transfer / Backup Data</Text>
              <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
                Move everything from old phone to new phone
              </Text>
            </View>
            <Pressable
              onPress={() => {
                haptics.tap();
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel="Close backup modal"
              style={[
                styles.closeBtn,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
            >
              <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
            </Pressable>
          </View>

          <View
            style={[
              styles.tabTrack,
              { backgroundColor: colors.creamMuted, borderColor: colors.border },
            ]}
          >
            <Pressable
              onPress={() => {
                haptics.select();
                setFeedback(null);
                setMode('export');
              }}
              style={[
                styles.tabBtn,
                mode === 'export' && {
                  backgroundColor: colors.creamCard,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <ArrowUpFromLine
                size={15}
                color={mode === 'export' ? accentInk : colors.inkMuted}
                strokeWidth={2.4}
              />
              <Text style={[styles.tabLabel, { color: mode === 'export' ? colors.ink : colors.inkMuted }]}>
                Old Phone (Export)
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                haptics.select();
                setFeedback(null);
                setMode('import');
              }}
              style={[
                styles.tabBtn,
                mode === 'import' && {
                  backgroundColor: colors.creamCard,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <ArrowDownToLine
                size={15}
                color={mode === 'import' ? accentInk : colors.inkMuted}
                strokeWidth={2.4}
              />
              <Text style={[styles.tabLabel, { color: mode === 'import' ? colors.ink : colors.inkMuted }]}>
                New Phone (Restore)
              </Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {feedback ? (
              <View
                style={[
                  styles.infoBox,
                  { backgroundColor: colors.sageSoft, borderColor: colors.sage },
                ]}
              >
                <CheckCircle2 size={16} color={sageInk} strokeWidth={2.4} />
                <Text style={[styles.infoText, { color: sageInk }]}>{feedback}</Text>
              </View>
            ) : null}

            {mode === 'export' ? (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.cardTitle, { color: colors.ink }]}>
                  Share Your Full Backup
                </Text>
                <Text style={[styles.cardDesc, { color: colors.inkSoft }]}>
                  Includes all focus sessions, fish, cats, garden, theme, notes, to-dos, reminders,
                  habits, Salah &amp; fasting logs, Finance entries, Savings goals, IOUs, bills, and
                  trip splits.
                </Text>

                <View style={styles.statsWrap}>
                  <Text style={[styles.statLine, { color: colors.inkMuted }]}>
                    • {focusState.sessions.length} focus sessions • {focusState.fish} fish
                  </Text>
                  <Text style={[styles.statLine, { color: colors.inkMuted }]}>
                    • {lifeState.notes.length} notes • {lifeState.todos.length} to-dos •{' '}
                    {lifeState.habits.length} habits
                  </Text>
                  <Text style={[styles.statLine, { color: colors.inkMuted }]}>
                    • {lifeState.finance.transactions.length} finance entries •{' '}
                    {lifeState.finance.savingsGoals.length} savings goals • {lifeState.trips.length}{' '}
                    trips
                  </Text>
                </View>

                <TactileButton
                  label="Export / Share Backup"
                  onPress={() => void handleExport()}
                  variant="peach"
                  size="lg"
                  fullWidth
                  icon={<ArrowUpFromLine size={18} color={colors.inkInverse} />}
                />

                <Text style={[styles.hintText, { color: colors.inkMuted }]}>
                  Tip: Send it to yourself on WhatsApp, Quick Share, Notes, or save in Google Drive.
                  On your new phone, copy that text and paste it in the New Phone tab.
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.cardTitle, { color: colors.ink }]}>
                  Paste Backup From Old Phone
                </Text>
                <Text style={[styles.cardDesc, { color: colors.inkSoft }]}>
                  Paste the full backup text you exported from your old phone below. We&apos;ll
                  verify it before replacing anything.
                </Text>

                <TextInput
                  value={pasteInput}
                  onChangeText={setPasteInput}
                  placeholder='{"format":"focuscat-backup",...}'
                  placeholderTextColor={colors.inkMuted}
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.pasteBox,
                    {
                      backgroundColor: colors.cream,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />

                {parsedPreview ? (
                  parsedPreview.ok ? (
                    <View
                      style={[
                        styles.previewBox,
                        { backgroundColor: colors.sageSoft, borderColor: colors.sage },
                      ]}
                    >
                      <Text style={[styles.previewTitle, { color: sageInk }]}>
                        Valid FocusCat Backup (v{parsedPreview.summary.appVersion})
                      </Text>
                      <Text style={[styles.previewText, { color: colors.inkSoft }]}>
                        {parsedPreview.summary.userName
                          ? `User: ${parsedPreview.summary.userName} • `
                          : ''}
                        {parsedPreview.summary.sessionsCount} sessions •{' '}
                        {parsedPreview.summary.unlockedCatsCount} cats •{' '}
                        {parsedPreview.summary.fish} fish
                      </Text>
                      <Text style={[styles.previewText, { color: colors.inkSoft }]}>
                        {parsedPreview.summary.notesCount} notes •{' '}
                        {parsedPreview.summary.habitsCount} habits •{' '}
                        {parsedPreview.summary.transactionsCount} finance entries •{' '}
                        {parsedPreview.summary.tripsCount} trips
                      </Text>
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.previewBox,
                        { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                      ]}
                    >
                      <Text
                        style={[
                          styles.previewTitle,
                          { color: isNight ? colors.danger : colors.dangerDark },
                        ]}
                      >
                        {parsedPreview.error}
                      </Text>
                    </View>
                  )
                ) : null}

                <TactileButton
                  label="Restore All Data"
                  onPress={handleRestore}
                  variant="sage"
                  size="lg"
                  fullWidth
                  disabled={!parsedPreview?.ok}
                  icon={<ArrowDownToLine size={18} color={colors.inkInverse} />}
                />
              </View>
            )}

            <View
              style={[
                styles.privacyBox,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
            >
              <ShieldCheck size={16} color={sageInk} strokeWidth={2.3} />
              <Text style={[styles.privacyText, { color: colors.inkMuted }]}>
                100% offline transfer — no FocusCat servers or cloud accounts ever see your backup.
              </Text>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 8, 16, 0.54)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '84%',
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
    gap: 10,
  },
  title: { fontFamily: fonts.black, fontSize: 20 },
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
    gap: 5,
    paddingVertical: 9,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabLabel: { fontFamily: fonts.extraBold, fontSize: 12 },
  body: { gap: 12, paddingBottom: 16 },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 15,
    gap: 10,
  },
  cardTitle: { fontFamily: fonts.black, fontSize: 16 },
  cardDesc: { fontFamily: fonts.semiBold, fontSize: 12.5, lineHeight: 18 },
  statsWrap: { gap: 3, paddingVertical: 4 },
  statLine: { fontFamily: fonts.bold, fontSize: 12 },
  hintText: { fontFamily: fonts.semiBold, fontSize: 11.5, lineHeight: 16, textAlign: 'center' },
  pasteBox: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: 12,
    minHeight: 112,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  previewBox: {
    borderRadius: radii.md,
    borderWidth: 1.2,
    padding: 11,
    gap: 3,
  },
  previewTitle: { fontFamily: fonts.extraBold, fontSize: 12.5 },
  previewText: { fontFamily: fonts.semiBold, fontSize: 11.5 },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.md,
    borderWidth: 1.2,
    padding: 10,
  },
  infoText: { flex: 1, fontFamily: fonts.bold, fontSize: 12 },
  privacyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.md,
    borderWidth: 1.2,
    padding: 10,
  },
  privacyText: { flex: 1, fontFamily: fonts.bold, fontSize: 11.5 },
});
