import React, { useState } from 'react';
import { AppShell } from '../components/AppShell';
import {
  GOOGLE_PLAY_SUBSCRIPTIONS_URL,
  PRO_BENEFITS,
  PRO_DISCLOSURE_LINES,
  PRO_PLANS,
  type ProPlanId,
} from '../constants/proPlans';
import type { ScreenId } from '../types/reed';

interface ReedProScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onCreateScript: () => void;
}

export function ReedProScreen({ onNavigate, onCreateScript }: ReedProScreenProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<ProPlanId>('annual');
  const [billingNotice, setBillingNotice] = useState<string | null>(null);

  const selectedPlan =
    PRO_PLANS.find((plan) => plan.id === selectedPlanId) ?? PRO_PLANS[0];

  const handleContinue = () => {
    setBillingNotice(
      `REED Pro (${selectedPlan.name} — ${selectedPlan.priceLabel}${selectedPlan.cadenceLabel}) is billed exclusively through Google Play on Android. Open REED on your Android device installed from Google Play to confirm your purchase.`
    );
  };

  return (
    <AppShell
      activeTab="settings"
      subtitle="REED Pro"
      onNavigate={onNavigate}
      onQuickCreate={onCreateScript}
    >
      <div className="flex flex-col gap-8">
        {/* Header / Navigation back */}
        <section className="flex flex-col gap-6 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="self-start inline-flex items-center gap-1.5 font-label text-[13px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors min-h-[36px]"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to settings</span>
          </button>

          <div className="flex flex-col gap-3 max-w-2xl">
            <h1 className="font-display text-[32px] leading-[38px] lg:text-[44px] lg:leading-[50px] tracking-[-0.6px] font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              Meet REED Pro
            </h1>
            <p className="font-title text-[18px] leading-[26px] lg:text-[20px] lg:leading-[28px] font-semibold text-light-primary dark:text-dark-primary text-balance">
              Your words. Your camera. Your flow. Without limits.
            </p>
            <p className="font-body text-[15px] leading-[24px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-[60ch]">
              Take your video recording experience further with REED Pro.
            </p>
          </div>
        </section>

        {/* Main 2-column responsive layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: Benefits & Google Play Management */}
          <section className="lg:col-span-5 flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Included with Pro
              </h2>
              <ul className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border-t border-b border-light-outline-variant dark:border-dark-outline-variant">
                {PRO_BENEFITS.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3 py-4">
                    <span
                      className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      check
                    </span>
                    <span className="font-body text-[15px] leading-[22px] text-light-on-surface dark:text-dark-on-surface">
                      {benefit}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <p className="font-body text-[13px] leading-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Already subscribed on Android?
              </p>
              <a
                href={GOOGLE_PLAY_SUBSCRIPTIONS_URL}
                target="_blank"
                rel="noreferrer"
                className="self-start inline-flex items-center gap-1.5 font-label text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline min-h-[36px]"
              >
                <span>Manage subscription on Google Play</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  open_in_new
                </span>
              </a>
            </div>
          </section>

          {/* Right: Plan Selection & Subscribe CTA */}
          <section className="lg:col-span-7 flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <h2 className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                Choose your plan
              </h2>

              <div
                role="radiogroup"
                aria-label="Choose your REED Pro plan"
                className="flex flex-col gap-3"
              >
                {PRO_PLANS.map((plan) => {
                  const isSelected = plan.id === selectedPlanId;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => {
                        setSelectedPlanId(plan.id);
                        setBillingNotice(null);
                      }}
                      className={`w-full text-left rounded-[10px] p-5 border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                        isSelected
                          ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-primary dark:border-dark-primary ring-1 ring-light-primary dark:ring-dark-primary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-title text-[17px] leading-[24px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                              {plan.name}
                            </span>
                            {plan.effectiveMonthlyLabel && (
                              <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                                · {plan.effectiveMonthlyLabel}
                              </span>
                            )}
                          </div>
                          <p
                            className={`font-body text-[13px] leading-[19px] ${
                              plan.savingsLabel
                                ? 'font-medium text-accent-text dark:text-dark-tertiary'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {plan.savingsLabel ?? plan.summary}
                          </p>
                        </div>

                        <div className="flex items-start gap-3 shrink-0">
                          <div className="text-right">
                            <span className="font-mono text-[22px] leading-[26px] font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                              {plan.priceLabel}
                            </span>
                            <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {plan.cadenceLabel}
                            </span>
                          </div>
                          <span
                            className={`mt-1 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'border-light-primary bg-light-primary text-light-on-primary dark:border-dark-primary dark:bg-dark-primary dark:text-dark-on-primary'
                                : 'border-light-outline dark:border-dark-outline'
                            }`}
                            aria-hidden="true"
                          >
                            {isSelected && (
                              <span className="w-2 h-2 rounded-full bg-current" />
                            )}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-1">
              <button
                type="button"
                onClick={handleContinue}
                className="w-full min-h-[52px] px-6 py-3 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[15px] font-semibold transition-colors hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary dark:focus-visible:ring-offset-dark-surface"
              >
                Continue with {selectedPlan.name} — {selectedPlan.priceLabel}
                {selectedPlan.cadenceLabel}
              </button>

              {billingNotice && (
                <div
                  role="status"
                  className="rounded-[8px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex flex-col gap-1">
                    <p className="font-title text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                      Google Play required to subscribe
                    </p>
                    <p className="font-body text-[13px] leading-[19px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {billingNotice}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss notice"
                    onClick={() => setBillingNotice(null)}
                    className="shrink-0 text-light-on-surface-variant hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:text-dark-on-surface"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-2 pt-2">
                {PRO_DISCLOSURE_LINES.map((line) => (
                  <p
                    key={line}
                    className="font-body text-[12px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
