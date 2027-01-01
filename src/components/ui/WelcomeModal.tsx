import { ShieldCheck, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PawIcon } from '@/components/ui/Icons';
import { TactileButton } from '@/components/ui/TactileButton';
import { useTheme } from '@/store/FocusCatContext';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface WelcomeModalProps {
  visible: boolean;
  initialName?: string;
  isFirstLaunch?: boolean;
  onSave: (name: string) => void;
  onSkip: () => void;
}

export function WelcomeModal({
  visible,
  initialName = '',
  isFirstLaunch = true,
  onSave,
  onSkip,
}: WelcomeModalProps) {
  const { colors, isNight } = useTheme();
  const [name, setName] = useState(initialName);

  useEffect(() => {
    if (visible) setName(initialName);
  }, [visible, initialName]);

  const handleSave = () => {
    const cleaned = name.trim().slice(0, 24);
    haptics.success();
    onSave(cleaned);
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

          <View style={[styles.iconWrap, { backgroundColor: colors.peachSoft }]}>
            <PawIcon size={32} color={colors.peach} />
          </View>

          <Text style={[styles.title, { color: colors.ink }]}>
            {isFirstLaunch ? 'Welcome to FocusCat!' : 'Your Profile & Privacy'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
            {isFirstLaunch
              ? 'What should Mochi call you? Just a friendly nickname — no account or login needed.'
              : 'Update your display name shown across FocusCat.'}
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
              100% offline &amp; private. All your focus logs, notes, prayers, fasts, finance, and
              trip splits stay only on your phone — nothing is uploaded anywhere.
            </Text>
          </View>

          <TactileButton
            label={isFirstLaunch ? "Let's Focus" : 'Save Name'}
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
    paddingHorizontal: 22,
  },
  card: {
    borderRadius: radii.xl + 2,
    borderWidth: 1.5,
    padding: 22,
    alignItems: 'center',
    gap: 12,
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
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  title: {
    fontFamily: fonts.black,
    fontSize: 22,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  input: {
    width: '100%',
    borderRadius: radii.md,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.extraBold,
    fontSize: 15,
    textAlign: 'center',
    marginTop: 2,
  },
  privacyBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1.2,
  },
  privacyText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 11.5,
    lineHeight: 16,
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
