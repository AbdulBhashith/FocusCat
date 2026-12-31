import { Target, X } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { SoftCard } from '@/components/ui/SoftCard';
import { TASK_SUGGESTIONS } from '@/domain/catalog';
import { useTheme } from '@/store/FocusCatContext';
import { fonts, radii } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

interface TaskComposerProps {
  value: string;
  onChangeText: (next: string) => void;
}

export function TaskComposer({ value, onChangeText }: TaskComposerProps) {
  const { colors, isNight } = useTheme();

  return (
    <SoftCard contentStyle={styles.card} lipHeight={4} radius={radii.xl}>
      <View style={styles.labelRow}>
        <View style={[styles.dot, { backgroundColor: colors.peach }]} />
        <Text style={[styles.microLabel, { color: colors.inkMuted }]}>WHAT ARE WE FOCUSING ON?</Text>
      </View>

      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: isNight ? colors.creamMuted : colors.peachTint,
            borderColor: value.trim() ? colors.peach : colors.border,
          },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: colors.peachSoft }]}>
          <Target size={16} color={isNight ? colors.peach : colors.peachDark} strokeWidth={2.5} />
        </View>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Name your focus session..."
          placeholderTextColor={colors.inkMuted}
          style={[styles.input, { color: colors.ink }]}
          returnKeyType="done"
          maxLength={48}
          accessibilityLabel="Focus session name"
        />
        {value.length > 0 ? (
          <Pressable
            onPress={() => {
              haptics.tap();
              onChangeText('');
            }}
            accessibilityRole="button"
            accessibilityLabel="Clear session name"
            style={[styles.clearBtn, { backgroundColor: colors.creamCard }]}
          >
            <X size={13} color={colors.inkMuted} strokeWidth={2.8} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
        keyboardShouldPersistTaps="handled"
      >
        {TASK_SUGGESTIONS.map((tag) => {
          const active = value.trim().toLowerCase() === tag.toLowerCase();
          return (
            <Pressable
              key={tag}
              onPress={() => {
                haptics.select();
                onChangeText(tag);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.peachSoft : colors.creamMuted,
                  borderColor: active ? colors.peach : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: active
                      ? isNight
                        ? colors.peach
                        : colors.peachDark
                      : colors.inkSoft,
                  },
                ]}
              >
                {tag}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </SoftCard>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 9,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  microLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 10,
    letterSpacing: 0.9,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: radii.md + 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 9,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontFamily: fonts.extraBold,
    fontSize: 15,
    paddingVertical: 2,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    gap: 6,
    paddingVertical: 1,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
  },
});
