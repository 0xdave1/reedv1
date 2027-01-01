export type ProPlanId = 'monthly' | 'annual';

export interface ProPlanSpec {
  id: ProPlanId;
  name: string;
  productId: string;
  priceLabel: string;
  cadenceLabel: string;
  billingAmountNgn: number;
  summary: string;
  savingsLabel?: string;
  effectiveMonthlyLabel?: string;
}

export const GOOGLE_PLAY_SUBSCRIPTIONS_URL =
  'https://play.google.com/store/account/subscriptions';

export const PRO_BENEFITS: readonly string[] = [
  'Unlimited floating teleprompter usage.',
  'Unlimited saved scripts.',
  'Access to all available Pro features.',
];

export const PRO_PLANS: readonly ProPlanSpec[] = [
  {
    id: 'annual',
    name: 'Annual',
    productId: 'reed_pro_annual',
    priceLabel: '₦25,000',
    cadenceLabel: '/year',
    billingAmountNgn: 25000,
    summary: 'Billed once a year through Google Play.',
    savingsLabel: 'Save ₦11,000 with the annual plan.',
    effectiveMonthlyLabel: '₦2,083/month equivalent',
  },
  {
    id: 'monthly',
    name: 'Monthly',
    productId: 'reed_pro_monthly',
    priceLabel: '₦3,000',
    cadenceLabel: '/month',
    billingAmountNgn: 3000,
    summary: 'Billed monthly through Google Play. Cancel anytime.',
  },
];

export const PRO_DISCLOSURE_LINES: readonly string[] = [
  'No free trial. Your subscription begins when you confirm your purchase through Google Play and automatically renews unless cancelled.',
  'You can manage or cancel your subscription through Google Play.',
];
