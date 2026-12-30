import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/store/FocusCatContext';
import { fonts, radii } from '@/theme/tokens';
import { FishIcon, FlameIcon } from './Icons';

interface FishPillProps {
  count: number;
  onPress?: () => void;
  compact?: boolean;
}

export function FishPill({ count, onPress, compact = false }: FishPillProps) {
  const { colors, isNight } = useTheme();
  const inner = (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: colors.skySoft,
          borderColor: isNight ? '#35516B' : '#CBE3F7',
        },
        compact && styles.compact,
      ]}
    >
      <FishIcon size={compact ? 16 : 19} color={colors.sky} accent="#C8E6FA" />
      <Text style={[styles.text, { color: isNight ? '#A9D6FA' : colors.skyDark }, compact && styles.compactText]}>
        {count}
      </Text>
    </View>
  );

  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${count} fish`}>
      {inner}
    </Pressable>
  );
}

interface StreakPillProps {
  days: number;
  compact?: boolean;
}

export function StreakPill({ days, compact = false }: StreakPillProps) {
  const { colors, isNight } = useTheme();
  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: colors.peachSoft,
          borderColor: isNight ? '#5C3C2F' : colors.border,
        },
        compact && styles.compact,
      ]}
    >
      <FlameIcon size={compact ? 15 : 17} color={colors.peach} accent={colors.honey} />
      <Text
        style={[
          styles.text,
          { color: isNight ? colors.peach : colors.peachDark },
          compact && styles.compactText,
        ]}
      >
        {days}
      </Text>
    </View>
  );
}

interface BadgePillProps {
  label: string;
  bg: string;
  ink: string;
  icon?: React.ReactNode;
}

export function BadgePill({ label, bg, ink, icon }: BadgePillProps) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon}
      <Text style={[styles.badgeText, { color: ink }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  compact: {
    paddingVertical: 4,
    paddingHorizontal: 9,
    gap: 4,
  },
  text: {
    fontFamily: fonts.extraBold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  compactText: {
    fontSize: 13,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: radii.pill,
  },
  badgeText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
