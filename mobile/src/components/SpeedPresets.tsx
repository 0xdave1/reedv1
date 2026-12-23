import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../theme/tokens';
import { resolveSpeedPreset, SPEED_PRESETS } from '../types/models';

interface SpeedPresetsProps {
  wpm: number;
  onSelectWpm: (wpm: number) => void;
  dark?: boolean;
}

export function SpeedPresets({ wpm, onSelectWpm, dark = false }: SpeedPresetsProps) {
  const activePreset = resolveSpeedPreset(wpm);

  return (
    <View style={styles.row}>
      {SPEED_PRESETS.map((preset) => {
        const active = activePreset === preset.id;
        return (
          <Pressable
            key={preset.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelectWpm(preset.wpm)}
            style={[
              styles.button,
              dark ? styles.buttonDark : styles.buttonLight,
              active && (dark ? styles.activeDark : styles.activeLight),
            ]}
          >
            <Text
              style={[
                styles.label,
                dark ? styles.textDark : styles.textLight,
                active && (dark ? styles.activeTextDark : styles.activeTextLight),
              ]}
            >
              {preset.label}
            </Text>
            <Text
              style={[
                styles.sub,
                dark ? styles.subDark : styles.subLight,
                active && (dark ? styles.activeSubDark : styles.activeSubLight),
              ]}
            >
              {preset.wpm}
            </Text>
          </Pressable>
        );
      })}
      <View
        style={[
          styles.button,
          dark ? styles.buttonDark : styles.buttonLight,
          activePreset === 'custom' && (dark ? styles.activeDark : styles.activeLight),
        ]}
      >
        <Text
          style={[
            styles.label,
            dark ? styles.textDark : styles.textLight,
            activePreset === 'custom' && (dark ? styles.activeTextDark : styles.activeTextLight),
          ]}
        >
          Custom
        </Text>
        <Text
          style={[
            styles.sub,
            dark ? styles.subDark : styles.subLight,
            activePreset === 'custom' && (dark ? styles.activeSubDark : styles.activeSubLight),
          ]}
        >
          {wpm}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  button: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    alignItems: 'center',
    borderWidth: 1,
  },
  buttonLight: {
    backgroundColor: colors.surfaceLowest,
    borderColor: colors.outlineVariant,
  },
  buttonDark: {
    backgroundColor: colors.darkSurfaceContainer,
    borderColor: colors.darkOutlineVariant,
  },
  activeLight: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  activeDark: {
    backgroundColor: colors.darkPrimary,
    borderColor: colors.darkPrimary,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  textLight: { color: colors.onSurface },
  textDark: { color: colors.darkOnSurface },
  activeTextLight: { color: colors.onPrimary },
  activeTextDark: { color: colors.darkOnPrimary },
  sub: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  subLight: { color: colors.onSurfaceVariant },
  subDark: { color: colors.darkOnSurfaceVariant },
  activeSubLight: { color: colors.onPrimaryContainer },
  activeSubDark: { color: colors.darkOnPrimary },
});
