import React from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ReedLogo } from '../components/ReedLogo';
import { colors, radii, spacing } from '../theme/tokens';
import {
  estimateReadingSeconds,
  formatReadingTime,
  type RootRoute,
  type ScriptRecord,
} from '../types/models';

interface HomeScreenProps {
  scripts: ScriptRecord[];
  wpm: number;
  onNavigate: (route: RootRoute) => void;
  onCreateScript: () => void;
  onOpenScript: (id: string) => void;
  onQuickRecord: () => void;
}

export function HomeScreen({
  scripts,
  wpm,
  onNavigate,
  onCreateScript,
  onOpenScript,
  onQuickRecord,
}: HomeScreenProps) {
  const recent = scripts.slice(0, 3);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <ReedLogo size="md" />
          <View>
            <Text style={styles.brand}>REED</Text>
            <Text style={styles.greeting}>Your words. Your camera. Your flow.</Text>
          </View>
        </View>
        <Pressable
          accessibilityLabel="Open settings"
          onPress={() => onNavigate('settings')}
          style={styles.iconBtn}
        >
          <Text style={styles.iconText}>⚙</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <Text style={styles.title}>Ready when you are.</Text>
          <Text style={styles.subtitle}>
            Create a script or jump straight into camera recording.
          </Text>
          <View style={styles.ctaStack}>
            <Pressable style={styles.primaryCta} onPress={onCreateScript}>
              <Text style={styles.primaryCtaText}>+ New Script</Text>
            </Pressable>
            <Pressable style={styles.secondaryCta} onPress={onQuickRecord}>
              <Text style={styles.secondaryCtaText}>Quick-start recording</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent scripts</Text>
            <Pressable onPress={() => onNavigate('scripts')}>
              <Text style={styles.link}>See all ({scripts.length})</Text>
            </Pressable>
          </View>

          {recent.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No scripts yet</Text>
              <Text style={styles.emptyBody}>
                Tap New Script to write or paste your first talking points.
              </Text>
            </View>
          ) : (
            recent.map((script) => {
              const est = formatReadingTime(estimateReadingSeconds(script.wordCount, wpm));
              return (
                <Pressable
                  key={script.id}
                  style={styles.scriptCard}
                  onPress={() => onOpenScript(script.id)}
                >
                  <Text style={styles.scriptTitle} numberOfLines={1}>
                    {script.title}
                  </Text>
                  <Text style={styles.scriptMeta}>
                    {script.wordCount} words · {est}
                  </Text>
                  <Text style={styles.scriptPreview} numberOfLines={2}>
                    {script.content || 'Empty draft — tap to write.'}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>

      <View style={styles.tabBar}>
        {[
          { label: 'Home', route: 'home' as RootRoute, active: true },
          { label: 'Scripts', route: 'scripts' as RootRoute, active: false },
          { label: 'Studio', route: 'teleprompter-settings' as RootRoute, active: false },
          { label: 'Settings', route: 'settings' as RootRoute, active: false },
        ].map((tab) => (
          <Pressable
            key={tab.route}
            onPress={() => onNavigate(tab.route)}
            style={styles.tabItem}
          >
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  brand: { fontSize: 15, fontWeight: '700', letterSpacing: 1.4, color: colors.onSurface },
  greeting: { fontSize: 12, color: colors.onSurfaceVariant },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 18, color: colors.onSurface },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: 100, gap: spacing.xxl },
  hero: { gap: spacing.sm, paddingTop: spacing.md },
  title: { fontSize: 30, fontWeight: '700', color: colors.onSurface, lineHeight: 36 },
  subtitle: { fontSize: 15, color: colors.onSurfaceVariant, lineHeight: 22 },
  ctaStack: { gap: spacing.sm, marginTop: spacing.md },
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
  secondaryCtaText: { color: colors.onSurface, fontSize: 15, fontWeight: '600' },
  section: { gap: spacing.md },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 20, fontWeight: '600', color: colors.onSurface },
  link: { fontSize: 13, fontWeight: '600', color: colors.primary },
  scriptCard: {
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: 4,
  },
  scriptTitle: { fontSize: 16, fontWeight: '600', color: colors.onSurface },
  scriptMeta: { fontSize: 12, color: colors.onSurfaceVariant, fontVariant: ['tabular-nums'] },
  scriptPreview: { fontSize: 14, color: colors.onSurfaceVariant, lineHeight: 20, marginTop: 4 },
  emptyCard: {
    backgroundColor: colors.surfaceLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.lg,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.xs,
  },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: colors.onSurface },
  emptyBody: { fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center' },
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
