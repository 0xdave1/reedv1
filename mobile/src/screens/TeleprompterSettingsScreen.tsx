import React from 'react';
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SpeedPresets } from '../components/SpeedPresets';
import { colors, radii, spacing } from '../theme/tokens';
import {
  estimateReadingSeconds,
  formatReadingTime,
  type CountdownSeconds,
  type RootRoute,
  type ScriptRecord,
  type TeleprompterSettings,
  type TextAlignment,
  type TextColorValue,
} from '../types/models';

interface TeleprompterSettingsScreenProps {
  script: ScriptRecord | null;
  settings: TeleprompterSettings;
  onUpdateSettings: (patch: Partial<TeleprompterSettings>) => Promise<void>;
  onNavigate: (route: RootRoute) => void;
  onLaunchAndroidOverlay: () => void;
}

const COLOR_OPTIONS: TextColorValue[] = ['#FFFFFF', '#DCEAD9', '#F6B756'];
const COUNTDOWN_OPTIONS: CountdownSeconds[] = [0, 3, 5, 10];

export function TeleprompterSettingsScreen({
  script,
  settings,
  onUpdateSettings,
  onNavigate,
  onLaunchAndroidOverlay,
}: TeleprompterSettingsScreenProps) {
  const est = script
    ? formatReadingTime(estimateReadingSeconds(script.wordCount, settings.wpm))
    : '0s';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Teleprompter setup</Text>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{script?.title ?? 'No script selected'}</Text>
              <Text style={styles.meta}>
                {script ? `${script.wordCount} words · ${est} est.` : 'Select a script'}
              </Text>
            </View>
            <Pressable onPress={() => onNavigate('scripts')}>
              <Text style={styles.link}>Change</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Reading speed</Text>
            <Text style={styles.wpmBig}>{settings.wpm} WPM</Text>
          </View>
          <SpeedPresets
            wpm={settings.wpm}
            onSelectWpm={(wpm) => void onUpdateSettings({ wpm })}
          />
          <View style={styles.stepperRow}>
            <Pressable
              style={styles.stepperBtn}
              onPress={() => void onUpdateSettings({ wpm: Math.max(60, settings.wpm - 10) })}
            >
              <Text style={styles.stepperText}>−10 WPM</Text>
            </Pressable>
            <Pressable
              style={styles.stepperBtn}
              onPress={() => void onUpdateSettings({ wpm: Math.min(300, settings.wpm + 10) })}
            >
              <Text style={styles.stepperText}>+10 WPM</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Font size</Text>
            <View style={styles.inlineStep}>
              <Pressable
                style={styles.smallBtn}
                onPress={() =>
                  void onUpdateSettings({ fontSize: Math.max(20, settings.fontSize - 2) })
                }
              >
                <Text style={styles.stepperText}>A-</Text>
              </Pressable>
              <Text style={styles.meta}>{settings.fontSize}dp</Text>
              <Pressable
                style={styles.smallBtn}
                onPress={() =>
                  void onUpdateSettings({ fontSize: Math.min(52, settings.fontSize + 2) })
                }
              >
                <Text style={styles.stepperText}>A+</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.rowBetween}>
            <Text style={styles.label}>Alignment</Text>
            <View style={styles.inlineStep}>
              {(['left', 'center', 'right'] as TextAlignment[]).map((align) => (
                <Pressable
                  key={align}
                  onPress={() => void onUpdateSettings({ textAlign: align })}
                  style={[
                    styles.smallBtn,
                    settings.textAlign === align && styles.smallBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.stepperText,
                      settings.textAlign === align && { color: colors.onPrimary },
                    ]}
                  >
                    {align.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.rowBetween}>
            <Text style={styles.label}>Text color</Text>
            <View style={styles.inlineStep}>
              {COLOR_OPTIONS.map((hex) => (
                <Pressable
                  key={hex}
                  onPress={() => void onUpdateSettings({ textColor: hex })}
                  style={[
                    styles.swatch,
                    { backgroundColor: hex },
                    settings.textColor === hex && styles.swatchActive,
                  ]}
                />
              ))}
            </View>
          </View>

          <View style={styles.rowBetween}>
            <Text style={styles.label}>Countdown</Text>
            <View style={styles.inlineStep}>
              {COUNTDOWN_OPTIONS.map((sec) => (
                <Pressable
                  key={sec}
                  onPress={() => void onUpdateSettings({ countdownSeconds: sec })}
                  style={[
                    styles.smallBtn,
                    settings.countdownSeconds === sec && styles.smallBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.stepperText,
                      settings.countdownSeconds === sec && { color: colors.onPrimary },
                    ]}
                  >
                    {sec === 0 ? 'Off' : `${sec}s`}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.rowBetween}>
            <Text style={styles.label}>Text mirroring</Text>
            <Switch
              value={settings.mirrorText}
              onValueChange={(mirrorText) => void onUpdateSettings({ mirrorText })}
              trackColor={{ true: colors.primary, false: colors.surfaceHigh }}
            />
          </View>

          <View style={styles.rowBetween}>
            <Text style={styles.label}>Remember reading position</Text>
            <Switch
              value={settings.rememberPosition}
              onValueChange={(rememberPosition) => void onUpdateSettings({ rememberPosition })}
              trackColor={{ true: colors.primary, false: colors.surfaceHigh }}
            />
          </View>
        </View>

        <View style={styles.ctaStack}>
          <Pressable style={styles.primaryCta} onPress={() => onNavigate('reading')}>
            <Text style={styles.primaryCtaText}>Start teleprompter</Text>
          </Pressable>
          <Pressable style={styles.secondaryCta} onPress={() => onNavigate('camera')}>
            <Text style={styles.secondaryCtaText}>Open Camera Studio</Text>
          </Pressable>
          {Platform.OS === 'android' && (
            <Pressable style={styles.secondaryCta} onPress={onLaunchAndroidOverlay}>
              <Text style={styles.secondaryCtaText}>Launch Android Floating Window</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <View style={styles.tabBar}>
        {[
          { label: 'Home', route: 'home' as RootRoute, active: false },
          { label: 'Scripts', route: 'scripts' as RootRoute, active: false },
          { label: 'Studio', route: 'teleprompter-settings' as RootRoute, active: true },
          { label: 'Settings', route: 'settings' as RootRoute, active: false },
        ].map((tab) => (
          <Pressable key={tab.route} onPress={() => onNavigate(tab.route)} style={styles.tabItem}>
            <Text style={[styles.tabLabel, tab.active && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: { padding: spacing.xl, gap: spacing.lg, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: '700', color: colors.onSurface },
  card: {
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.onSurface },
  meta: { fontSize: 12, color: colors.onSurfaceVariant, fontVariant: ['tabular-nums'] },
  link: { fontSize: 13, fontWeight: '600', color: colors.primary },
  wpmBig: { fontSize: 22, fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] },
  stepperRow: { flexDirection: 'row', gap: spacing.sm },
  stepperBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.sm,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: colors.surfaceLow,
  },
  stepperText: { fontSize: 12, fontWeight: '600', color: colors.onSurface },
  label: { fontSize: 14, color: colors.onSurface },
  inlineStep: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
  },
  smallBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  swatch: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  swatchActive: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  ctaStack: { gap: spacing.sm },
  primaryCta: {
    minHeight: 48,
    backgroundColor: colors.primary,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaText: { color: colors.onPrimary, fontSize: 15, fontWeight: '600' },
  secondaryCta: {
    minHeight: 48,
    backgroundColor: colors.surfaceLowest,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryCtaText: { color: colors.onSurface, fontSize: 14, fontWeight: '600' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    paddingVertical: spacing.md,
  },
  tabItem: { flex: 1, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  tabLabel: { fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant },
  tabLabelActive: { color: colors.primary },
});
