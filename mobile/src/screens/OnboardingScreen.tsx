import React, { useState } from 'react';
import { Platform, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { ReedLogo } from '../components/ReedLogo';
import { colors, radii, spacing } from '../theme/tokens';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const STEPS = [
  {
    kicker: '01 · Prepare',
    title: 'Your words. Your camera. Your flow.',
    body: 'Write or paste scripts locally in SQLite and see calibrated speaking time before you press record.',
  },
  {
    kicker: '02 · Position',
    title: 'Keep your eyes where they belong.',
    body: 'High-contrast text and a subtle reading line guide anchor your gaze right beside the camera lens.',
  },
  {
    kicker: '03 · Perform',
    title: Platform.OS === 'android' ? 'Float above any camera app.' : 'Record with an integrated lens overlay.',
    body:
      Platform.OS === 'android'
        ? 'Grant "Display over other apps" permission anytime in Settings to launch REED’s native floating window over your preferred camera.'
        : 'REED integrates directly with iOS AVFoundation for crisp video recording with your scrolling script positioned near the lens.',
  },
] as const;

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <ReedLogo size="sm" />
          <Text style={styles.brandText}>REED</Text>
        </View>
        <Pressable onPress={onComplete} hitSlop={12}>
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.card}>
          <Text style={styles.kicker}>{current.kicker}</Text>
          <View style={styles.wireframe}>
            <View style={[styles.bar, { width: '74%', backgroundColor: colors.onSurface }]} />
            <View style={[styles.bar, { width: '98%' }]} />
            <View style={[styles.bar, { width: '82%' }]} />
            <View style={[styles.bar, { width: '60%' }]} />
          </View>
          <Text style={styles.caption}>Local-first · No account required</Text>
        </View>

        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.description}>{current.body}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.progressRow}>
          <View style={styles.dots}>
            {STEPS.map((_, idx) => (
              <Pressable
                key={idx}
                onPress={() => setStep(idx)}
                style={[styles.dot, idx === step && styles.dotActive]}
              />
            ))}
          </View>
          <Text style={styles.counter}>
            {step + 1} / {STEPS.length}
          </Text>
        </View>

        <Pressable
          style={styles.cta}
          onPress={() => {
            if (step < STEPS.length - 1) setStep(step + 1);
            else onComplete();
          }}
        >
          <Text style={styles.ctaText}>{step < STEPS.length - 1 ? 'Continue' : 'Get started'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1.6,
    color: colors.onSurface,
  },
  skip: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  body: {
    gap: spacing.lg,
  },
  card: {
    backgroundColor: colors.surfaceLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  kicker: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  wireframe: {
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  bar: {
    height: 8,
    borderRadius: 3,
    backgroundColor: colors.outlineVariant,
  },
  caption: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: colors.onSurface,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.onSurfaceVariant,
  },
  footer: {
    gap: spacing.lg,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dot: {
    height: 8,
    width: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.outlineVariant,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.primary,
  },
  counter: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  cta: {
    minHeight: 48,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  ctaText: {
    color: colors.onPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
});
