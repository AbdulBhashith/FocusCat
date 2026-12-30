import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/store/FocusCatContext';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

type ButtonVariant = 'peach' | 'sage' | 'sky' | 'honey' | 'lavender' | 'cream' | 'blush';
type ButtonSize = 'sm' | 'md' | 'lg';

const SIZE_STYLES: Record<ButtonSize, { pv: number; ph: number; fs: number; lipH: number; radius: number }> = {
  sm: { pv: 9, ph: 14, fs: 13, lipH: 3, radius: radii.sm + 2 },
  md: { pv: 13, ph: 20, fs: 15, lipH: 4, radius: radii.md + 2 },
  lg: { pv: 16, ph: 26, fs: 17, lipH: 5, radius: radii.lg },
};

interface TactileButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function TactileButton({
  label,
  onPress,
  variant = 'peach',
  size = 'md',
  icon,
  disabled = false,
  fullWidth = false,
  style,
  accessibilityLabel,
}: TactileButtonProps) {
  const { colors, isNight } = useTheme();
  const pressed = useSharedValue(0);

  const variantMap: Record<
    ButtonVariant,
    { bg: string; lip: string; text: string; border?: string }
  > = {
    peach: { bg: colors.peach, lip: colors.peachDark, text: colors.inkInverse },
    sage: { bg: colors.sage, lip: colors.sageDark, text: colors.inkInverse },
    sky: { bg: colors.sky, lip: colors.skyDark, text: colors.inkInverse },
    honey: { bg: colors.honey, lip: colors.honeyDark, text: '#3A2B24' },
    lavender: { bg: colors.lavender, lip: colors.lavenderDark, text: colors.inkInverse },
    blush: { bg: colors.blush, lip: colors.blushDark, text: colors.inkInverse },
    cream: {
      bg: colors.creamCard,
      lip: colors.lipNeutral,
      text: colors.ink,
      border: colors.borderStrong,
    },
  };

  const v = variantMap[variant];
  const s = SIZE_STYLES[size];

  const faceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressed.value * s.lipH }],
  }));

  const handlePressIn = () => {
    if (disabled) return;
    pressed.value = withSpring(1, { damping: 18, stiffness: 420 });
  };

  const handlePressOut = () => {
    pressed.value = withSpring(0, { damping: 14, stiffness: 360 });
  };

  const handlePress = () => {
    if (disabled) return;
    haptics.press();
    onPress();
  };

  const disabledLip = isNight ? '#1E1916' : '#DED4C7';
  const disabledBg = isNight ? '#332A26' : '#EDE6DC';
  const disabledBorder = isNight ? '#443933' : '#E0D6C9';

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      style={[
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        style,
      ]}
    >
      <View
        style={[
          styles.wrapper,
          {
            paddingBottom: s.lipH,
            borderRadius: s.radius,
            backgroundColor: disabled ? disabledLip : v.lip,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.face,
            {
              backgroundColor: disabled ? disabledBg : v.bg,
              borderRadius: s.radius,
              paddingVertical: s.pv,
              paddingHorizontal: s.ph,
              borderColor: disabled ? disabledBorder : v.border ?? 'transparent',
              borderWidth: v.border || disabled ? 1.5 : 0,
            },
            faceStyle,
          ]}
        >
          {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
          <Text
            style={[
              styles.label,
              {
                color: disabled ? colors.inkMuted : v.text,
                fontSize: s.fs,
              },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.78,
  },
  wrapper: {
    alignSelf: 'stretch',
  },
  face: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.extraBold,
    letterSpacing: 0.2,
  },
});
