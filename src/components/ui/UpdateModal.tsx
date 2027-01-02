import { Download, ExternalLink, ShieldCheck, Sparkles, X } from 'lucide-react-native';
import React from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { TactileButton } from '@/components/ui/TactileButton';
import {
  cleanReleaseNotes,
  formatBytes,
  formatReleaseDate,
  type ReleaseInfo,
} from '@/domain/updater';
import { useTheme } from '@/store/FocusCatContext';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface UpdateModalProps {
  visible: boolean;
  currentVersion: string;
  release: ReleaseInfo | null;
  onClose: () => void;
}

export function UpdateModal({
  visible,
  currentVersion,
  release,
  onClose,
}: UpdateModalProps) {
  const { colors, isNight, themeId } = useTheme();
  const isGlass = themeId === 'glass';

  if (!release) return null;

  const sizeLabel = formatBytes(release.apkSizeBytes);
  const dateLabel = formatReleaseDate(release.publishedAt);
  const notes = cleanReleaseNotes(release.notes);
  const metaParts = [dateLabel, sizeLabel].filter(Boolean);
  const accentInk = isNight ? colors.peach : colors.peachDark;

  const handleDownload = () => {
    haptics.success();
    const target = release.apkUrl ?? release.releaseUrl;
    void Linking.openURL(target).catch(() => {});
    onClose();
  };

  const handleOpenRelease = () => {
    haptics.select();
    void Linking.openURL(release.releaseUrl).catch(() => {});
  };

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
            styles.card,
            {
              backgroundColor: isGlass
                ? isNight
                  ? 'rgba(15, 23, 42, 0.90)'
                  : 'rgba(241, 247, 253, 0.95)'
                : colors.cream,
              borderColor: isGlass
                ? isNight
                  ? 'rgba(255, 255, 255, 0.22)'
                  : 'rgba(255, 255, 255, 0.92)'
                : colors.borderStrong,
            },
          ]}
          onPress={() => {}}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.badgeIcon, { backgroundColor: colors.peachSoft }]}>
              <Sparkles size={20} color={accentInk} strokeWidth={2.4} />
            </View>
            <View style={styles.headerCopy}>
              <Text style={[styles.title, { color: colors.ink }]}>
                Update Available
              </Text>
              <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
                v{currentVersion} → v{release.version}
                {metaParts.length > 0 ? ` • ${metaParts.join(' • ')}` : ''}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                haptics.tap();
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel="Close update prompt"
              style={[
                styles.closeBtn,
                { backgroundColor: colors.creamCard, borderColor: colors.border },
              ]}
            >
              <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* Release notes */}
          <View
            style={[
              styles.notesBox,
              {
                backgroundColor: colors.creamCard,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.notesHeading, { color: colors.inkMuted }]}>
              WHAT&apos;S NEW IN {release.tagName.toUpperCase()}
            </Text>
            <ScrollView
              style={styles.notesScroll}
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.notesText, { color: colors.inkSoft }]}>
                {notes || 'Bug fixes, polish, and improvements for FocusCat.'}
              </Text>
            </ScrollView>
          </View>

          {/* Reassurance */}
          <View style={styles.safeRow}>
            <ShieldCheck
              size={15}
              color={isNight ? colors.sage : colors.sageDark}
              strokeWidth={2.4}
            />
            <Text style={[styles.safeText, { color: colors.inkSoft }]}>
              Installs cleanly over your current app — all offline data stays safe.
            </Text>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <TactileButton
              label={release.apkUrl ? `Download APK${sizeLabel ? ` (${sizeLabel})` : ''}` : 'Open Release'}
              icon={<Download size={18} color="#FFFFFF" strokeWidth={2.5} />}
              onPress={handleDownload}
              variant="peach"
              fullWidth
            />
            <View style={styles.secondaryRow}>
              <Pressable
                onPress={handleOpenRelease}
                accessibilityRole="button"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: colors.creamCard, borderColor: colors.border },
                ]}
              >
                <ExternalLink size={15} color={colors.inkSoft} strokeWidth={2.3} />
                <Text style={[styles.secondaryText, { color: colors.inkSoft }]}>
                  Release Notes
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  haptics.tap();
                  onClose();
                }}
                accessibilityRole="button"
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: colors.creamMuted, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.secondaryText, { color: colors.inkMuted }]}>
                  Later
                </Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(7, 11, 20, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radii.xl + 2,
    borderWidth: 1.5,
    padding: 18,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  badgeIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: { flex: 1 },
  title: {
    fontFamily: fonts.black,
    fontSize: 19,
  },
  subtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notesBox: {
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 12,
    gap: 6,
  },
  notesHeading: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
    letterSpacing: 0.7,
  },
  notesScroll: {
    maxHeight: 190,
  },
  notesText: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    lineHeight: 19.5,
  },
  safeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 2,
  },
  safeText: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
  },
  actions: {
    gap: 10,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  secondaryText: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
});
