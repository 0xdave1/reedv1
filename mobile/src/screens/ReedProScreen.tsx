import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  GOOGLE_PLAY_SUBSCRIPTIONS_URL,
  PRO_BENEFITS,
  PRO_DISCLOSURE_LINES,
  PRO_PLANS,
  type ProPlanId,
} from '../constants/proPlans';
import { colors, radii, spacing } from '../theme/tokens';

interface ReedProScreenProps {
  onClose: () => void;
}

export function ReedProScreen({ onClose }: ReedProScreenProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<ProPlanId>('annual');

  const selectedPlan =
    PRO_PLANS.find((plan) => plan.id === selectedPlanId) ?? PRO_PLANS[0];

  function handleContinue() {
    if (Platform.OS !== 'android') {
      Alert.alert(
        'Google Play Billing',
        'REED Pro subscriptions shown here are billed through Google Play on Android devices.'
      );
      return;
    }

    Alert.alert(
      'Google Play Billing not yet linked',
      `To accept live purchases for ${selectedPlan.name} (${selectedPlan.priceLabel}${selectedPlan.cadenceLabel}), connect Google Play Billing in your Play Console release build using product ID "${selectedPlan.productId}".`
    );
  }

  function handleManageSubscriptions() {
    void Linking.openURL(GOOGLE_PLAY_SUBSCRIPTIONS_URL).catch(() => {
      Alert.alert(
        'Unable to open Google Play',
        'Open the Google Play Store app and go to Payments & subscriptions > Subscriptions.'
      );
    });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onClose}
          style={styles.backBtn}
        >
          <Text style={styles.backText}>Back</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <Text style={styles.heading}>Meet REED Pro</Text>
          <Text style={styles.tagline}>
            Your words. Your camera. Your flow. Without limits.
          </Text>
          <Text style={styles.lead}>
            Take your video recording experience further with REED Pro.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Included with Pro</Text>
          <View style={styles.benefitsList}>
            {PRO_BENEFITS.map((benefit, index) => (
              <View
                key={benefit}
                style={[
                  styles.benefitRow,
                  index === PRO_BENEFITS.length - 1 && styles.benefitRowLast,
                ]}
              >
                <Text style={styles.checkMark}>✓</Text>
                <Text style={styles.benefitText}>{benefit}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.plansHeading}>Choose your plan</Text>
          <View style={styles.planList}>
            {PRO_PLANS.map((plan) => {
              const isSelected = plan.id === selectedPlanId;
              return (
                <Pressable
                  key={plan.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  onPress={() => setSelectedPlanId(plan.id)}
                  style={[styles.planCard, isSelected && styles.planCardSelected]}
                >
                  <View style={styles.planHeader}>
                    <View style={styles.planCopy}>
                      <Text style={styles.planName}>{plan.name}</Text>
                      <Text
                        style={[
                          styles.planSub,
                          plan.savingsLabel ? styles.planSavings : undefined,
                        ]}
                      >
                        {plan.savingsLabel ?? plan.summary}
                      </Text>
                      {plan.effectiveMonthlyLabel && (
                        <Text style={styles.planEquiv}>
                          {plan.effectiveMonthlyLabel}
                        </Text>
                      )}
                    </View>
                    <View style={styles.priceBlock}>
                      <Text style={styles.price}>{plan.priceLabel}</Text>
                      <Text style={styles.cadence}>{plan.cadenceLabel}</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={handleContinue}
          style={styles.primaryCta}
        >
          <Text style={styles.primaryCtaText}>
            Continue with {selectedPlan.name} — {selectedPlan.priceLabel}
            {selectedPlan.cadenceLabel}
          </Text>
        </Pressable>

        <View style={styles.disclosureBlock}>
          {PRO_DISCLOSURE_LINES.map((line) => (
            <Text key={line} style={styles.disclosure}>
              {line}
            </Text>
          ))}
          <Pressable
            accessibilityRole="link"
            onPress={handleManageSubscriptions}
            style={styles.manageBtn}
          >
            <Text style={styles.manageText}>
              Manage subscription on Google Play
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  topBar: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingRight: spacing.lg,
  },
  backText: { fontSize: 15, fontWeight: '600', color: colors.primary },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: 48,
    gap: spacing.xxl,
  },
  hero: { gap: spacing.sm },
  heading: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    color: colors.onSurface,
  },
  tagline: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '600',
    color: colors.primary,
  },
  lead: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.onSurfaceVariant,
  },
  section: { gap: spacing.sm },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  benefitsList: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.outlineVariant,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.outlineVariant,
  },
  benefitRowLast: { borderBottomWidth: 0 },
  checkMark: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    lineHeight: 22,
  },
  benefitText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: colors.onSurface,
  },
  plansHeading: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.onSurface,
  },
  planList: { gap: spacing.md },
  planCard: {
    backgroundColor: colors.surfaceLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  planCardSelected: {
    backgroundColor: colors.surfaceLowest,
    borderColor: colors.primary,
    borderWidth: 2,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  planCopy: { flex: 1, gap: 4 },
  planName: { fontSize: 17, fontWeight: '600', color: colors.onSurface },
  planSub: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.onSurfaceVariant,
  },
  planSavings: {
    color: colors.accentText,
    fontWeight: '600',
  },
  planEquiv: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  priceBlock: { alignItems: 'flex-end' },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  cadence: { fontSize: 12, color: colors.onSurfaceVariant },
  primaryCta: {
    minHeight: 52,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primaryCtaText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.onPrimary,
  },
  disclosureBlock: { gap: spacing.sm },
  disclosure: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
  manageBtn: {
    alignSelf: 'flex-start',
    minHeight: 40,
    justifyContent: 'center',
  },
  manageText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
});
