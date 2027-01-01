import React, { useState } from 'react';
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
import {
  hasOverlayPermission,
  requestOverlayPermission,
} from '../../modules/reed-floating-overlay';
import { colors, radii, spacing } from '../theme/tokens';
import type { RootRoute, TeleprompterSettings } from '../types/models';

interface SettingsScreenProps {
  settings: TeleprompterSettings;
  onUpdateSettings: (patch: Partial<TeleprompterSettings>) => Promise<void>;
  onNavigate: (route: RootRoute) => void;
}

export function SettingsScreen({
  settings,
  onUpdateSettings,
  onNavigate,
}: SettingsScreenProps) {
  const [overlayGranted, setOverlayGranted] = useState(() =>
    Platform.OS === 'android' ? hasOverlayPermission() : false
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Settings</Text>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Subscription</Text>
          <View style={styles.card}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onNavigate('pro')}
              style={styles.row}
            >
              <View style={{ flex: 1, paddingRight: spacing.md }}>
                <Text style={styles.label}>REED Pro</Text>
                <Text style={styles.value}>₦3,000/month or ₦25,000/year</Text>
              </View>
              <Text style={styles.link}>View plans</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Reading preferences</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Default speed</Text>
              <Text style={styles.value}>{settings.wpm} WPM</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Font size</Text>
              <Text style={styles.value}>{settings.fontSize}dp</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Line spacing</Text>
              <Text style={styles.value}>{settings.lineSpacing.toFixed(1)}x</Text>
            </View>
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Display &amp; Playback</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Text mirroring</Text>
              <Switch
                value={settings.mirrorText}
                onValueChange={(mirrorText) => void onUpdateSettings({ mirrorText })}
                trackColor={{ true: colors.primary, false: colors.surfaceHigh }}
              />
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Remember reading position</Text>
              <Switch
                value={settings.rememberPosition}
                onValueChange={(rememberPosition) => void onUpdateSettings({ rememberPosition })}
                trackColor={{ true: colors.primary, false: colors.surfaceHigh }}
              />
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Auto-start after countdown</Text>
              <Switch
                value={settings.autoStartAfterCountdown}
                onValueChange={(autoStartAfterCountdown) =>
                  void onUpdateSettings({ autoStartAfterCountdown })
                }
                trackColor={{ true: colors.primary, false: colors.surfaceHigh }}
              />
            </View>
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Camera &amp; Permissions</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Default lens</Text>
              <Pressable
                onPress={() =>
                  void onUpdateSettings({
                    cameraLens: settings.cameraLens === 'front' ? 'back' : 'front',
                  })
                }
              >
                <Text style={styles.link}>
                  {settings.cameraLens === 'front' ? 'Front camera' : 'Rear camera'}
                </Text>
              </Pressable>
            </View>
            {Platform.OS === 'android' && (
              <View style={styles.row}>
                <Text style={styles.label}>Overlay permission</Text>
                <Pressable
                  onPress={async () => {
                    const granted = await requestOverlayPermission();
                    setOverlayGranted(granted);
                  }}
                >
                  <Text style={styles.link}>
                    {overlayGranted ? 'Granted' : 'Enable in Settings'}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>About REED</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Version</Text>
              <Text style={styles.value}>1.0.0 (V1)</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Storage</Text>
              <Text style={styles.value}>Local SQLite</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.tabBar}>
        {[
          { label: 'Home', route: 'home' as RootRoute, active: false },
          { label: 'Scripts', route: 'scripts' as RootRoute, active: false },
          { label: 'Studio', route: 'teleprompter-settings' as RootRoute, active: false },
          { label: 'Settings', route: 'settings' as RootRoute, active: true },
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
  scroll: { padding: spacing.xl, gap: spacing.xl, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: '700', color: colors.onSurface },
  group: { gap: spacing.sm },
  groupTitle: { fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant },
  card: {
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.outlineVariant,
  },
  label: { fontSize: 15, color: colors.onSurface },
  value: { fontSize: 13, color: colors.onSurfaceVariant, fontVariant: ['tabular-nums'] },
  link: { fontSize: 13, fontWeight: '600', color: colors.primary },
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
