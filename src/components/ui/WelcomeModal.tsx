import { ShieldCheck, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { TactileButton } from '@/components/ui/TactileButton';
import { AVATAR_OPTIONS, UserAvatar } from '@/components/ui/UserAvatar';
import type { AvatarId } from '@/domain/types';
import { useTheme } from '@/store/FocusCatContext';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface WelcomeModalProps {
  visible: boolean;
  initialName?: string;
  initialAvatarId?: AvatarId;
  isFirstLaunch?: boolean;
  onSave: (name: string, avatarId: AvatarId) => void;
  onSkip: () => void;
}

export function WelcomeModal({
  visible,
  initialName = '',
  initialAvatarId = 'initials',
  isFirstLaunch = true,
  onSave,
  onSkip,
}: WelcomeModalProps) {
  const { colors, isNight } = useTheme();
  const [name, setName] = useState(initialName);
  const [avatarId, setAvatarId] = useState<AvatarId>(initialAvatarId);

  useEffect(() => {
    if (visible) {
      setName(initialName);
      setAvatarId(initialAvatarId);
    }
  }, [visible, initialName, initialAvatarId]);

  const handleSave = () => {
    const cleaned = name.trim().slice(0, 24);
    haptics.success();
    onSave(cleaned, avatarId);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onSkip}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.creamCard,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          {!isFirstLaunch ? (
            <Pressable
              onPress={() => {
                haptics.tap();
                onSkip();
              }}
              accessibilityRole="button"
              accessibilityLabel="Close profile modal"
              style={[
                styles.closeBtn,
                { backgroundColor: colors.creamMuted, borderColor: colors.border },
              ]}
            >
              <X size={16} color={colors.inkSoft} strokeWidth={2.5} />
            </Pressable>
          ) : null}

          <UserAvatar avatarId={avatarId} userName={name} size={68} />

          <Text style={[styles.title, { color: colors.ink }]}>
            {isFirstLaunch ? 'Welcome to FocusCat!' : 'Your Profile & Avatar'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
            {isFirstLaunch
              ? 'Pick a display picture and a friendly name — no account or login needed.'
              : 'Choose your display picture and edit your name.'}
          </Text>

          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Enter your name (e.g. Abdul)"
            placeholderTextColor={colors.inkMuted}
            maxLength={24}
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={handleSave}
            style={[
              styles.input,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
                color: colors.ink,
              },
            ]}
          />

          <Text style={[styles.pickerLabel, { color: colors.inkMuted }]}>
            CHOOSE DISPLAY PICTURE
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.avatarRow}
          >
            {AVATAR_OPTIONS.map((opt) => {
              const selected = opt.id === avatarId;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => {
                    haptics.select();
                    setAvatarId(opt.id);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${opt.label} display picture`}
                  style={[
                    styles.avatarChoice,
                    {
                      backgroundColor: selected ? colors.peachSoft : colors.cream,
                      borderColor: selected ? colors.peach : colors.border,
                    },
                  ]}
                >
                  <UserAvatar avatarId={opt.id} userName={name} size={42} />
                  <Text
                    style={[
                      styles.avatarChoiceLabel,
                      {
                        color: selected
                          ? isNight
                            ? colors.peach
                            : colors.peachDark
                          : colors.inkMuted,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View
            style={[
              styles.privacyBox,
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
            <Text
              style={[
                styles.privacyText,
                { color: isNight ? colors.sage : colors.sageDark },
              ]}
            >
              100% offline &amp; private. Everything stays only on your phone — nothing is uploaded anywhere.
            </Text>
          </View>

          <TactileButton
            label={isFirstLaunch ? "Let's Focus" : 'Save Profile'}
            onPress={handleSave}
            variant="peach"
            size="lg"
            fullWidth
          />

          {isFirstLaunch ? (
            <Pressable
              onPress={() => {
                haptics.tap();
                onSkip();
              }}
              style={styles.skipBtn}
            >
              <Text style={[styles.skipText, { color: colors.inkMuted }]}>
                Skip for now
              </Text>
            </Pressable>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 13, 10, 0.56)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  card: {
    borderRadius: radii.xl + 2,
    borderWidth: 1.5,
    padding: 20,
    alignItems: 'center',
    gap: 11,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fonts.black,
    fontSize: 21,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  input: {
    width: '100%',
    borderRadius: radii.md,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: fonts.extraBold,
    fontSize: 15,
    textAlign: 'center',
  },
  pickerLabel: {
    alignSelf: 'flex-start',
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
    letterSpacing: 0.7,
    marginTop: 2,
    marginLeft: 2,
  },
  avatarRow: {
    gap: 8,
    paddingVertical: 2,
    paddingRight: 4,
  },
  avatarChoice: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: radii.md,
    borderWidth: 1.5,
    minWidth: 62,
  },
  avatarChoiceLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 10,
  },
  privacyBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radii.md,
    borderWidth: 1.2,
  },
  privacyText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 11.5,
    lineHeight: 15.5,
  },
  skipBtn: {
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  skipText: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
});
