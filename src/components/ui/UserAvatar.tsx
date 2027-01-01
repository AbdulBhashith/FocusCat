import { Heart, Leaf, Moon, Sun, User } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CatIllustration } from '@/components/cat/CatIllustration';
import { CAT_MAP } from '@/domain/catalog';
import type { AvatarId, CatId } from '@/domain/types';
import { useTheme } from '@/store/FocusCatContext';
import { fonts } from '@/theme/tokens';

export const AVATAR_OPTIONS: readonly { id: AvatarId; label: string }[] = [
  { id: 'initials', label: 'Initials' },
  { id: 'mochi', label: 'Mochi' },
  { id: 'yuzu', label: 'Yuzu' },
  { id: 'miso', label: 'Miso' },
  { id: 'taro', label: 'Taro' },
  { id: 'matcha', label: 'Matcha' },
  { id: 'pudding', label: 'Pudding' },
  { id: 'emblem-moon', label: 'Moon' },
  { id: 'emblem-leaf', label: 'Leaf' },
  { id: 'emblem-sun', label: 'Sun' },
  { id: 'emblem-heart', label: 'Heart' },
];

const CAT_AVATAR_IDS: readonly CatId[] = ['mochi', 'yuzu', 'miso', 'taro', 'matcha', 'pudding'];

function isCatAvatar(id: AvatarId): id is CatId {
  return (CAT_AVATAR_IDS as readonly string[]).includes(id);
}

interface UserAvatarProps {
  avatarId: AvatarId;
  userName?: string;
  size?: number;
}

export function UserAvatar({ avatarId, userName = '', size = 40 }: UserAvatarProps) {
  const { colors, isNight } = useTheme();
  const radius = Math.round(size * 0.35);
  const iconSize = Math.round(size * 0.48);

  if (isCatAvatar(avatarId)) {
    const breed = CAT_MAP[avatarId];
    return (
      <View
        style={[
          styles.frame,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: isNight ? colors.creamMuted : breed.accentBg,
            borderColor: colors.borderStrong,
          },
        ]}
      >
        <CatIllustration
          catId={avatarId}
          accessoryId={null}
          collarColorId="peach"
          mood="happy"
          size={Math.round(size * 0.92)}
          showShadow={false}
        />
      </View>
    );
  }

  if (avatarId === 'emblem-moon') {
    return (
      <View
        style={[
          styles.frame,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: colors.lavenderSoft,
            borderColor: isNight ? colors.borderStrong : colors.lavender,
          },
        ]}
      >
        <Moon size={iconSize} color={isNight ? colors.lavender : colors.lavenderDark} strokeWidth={2.3} />
      </View>
    );
  }

  if (avatarId === 'emblem-leaf') {
    return (
      <View
        style={[
          styles.frame,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: colors.sageSoft,
            borderColor: isNight ? colors.borderStrong : colors.sage,
          },
        ]}
      >
        <Leaf size={iconSize} color={isNight ? colors.sage : colors.sageDark} strokeWidth={2.3} />
      </View>
    );
  }

  if (avatarId === 'emblem-sun') {
    return (
      <View
        style={[
          styles.frame,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: colors.honeySoft,
            borderColor: isNight ? colors.borderStrong : colors.honey,
          },
        ]}
      >
        <Sun size={iconSize} color={isNight ? colors.honey : colors.honeyDark} strokeWidth={2.3} />
      </View>
    );
  }

  if (avatarId === 'emblem-heart') {
    return (
      <View
        style={[
          styles.frame,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: colors.blushSoft,
            borderColor: isNight ? colors.borderStrong : colors.blush,
          },
        ]}
      >
        <Heart size={iconSize} color={isNight ? colors.blush : colors.blushDark} strokeWidth={2.3} />
      </View>
    );
  }

  // Initials fallback
  const trimmed = userName.trim();
  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: colors.peachSoft,
          borderColor: colors.peach,
        },
      ]}
    >
      {trimmed ? (
        <Text
          style={[
            styles.initial,
            {
              color: isNight ? colors.peach : colors.peachDark,
              fontSize: Math.round(size * 0.44),
            },
          ]}
        >
          {trimmed.slice(0, 1).toUpperCase()}
        </Text>
      ) : (
        <User
          size={iconSize}
          color={isNight ? colors.peach : colors.peachDark}
          strokeWidth={2.4}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initial: {
    fontFamily: fonts.black,
  },
});
