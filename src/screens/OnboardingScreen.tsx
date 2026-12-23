import React, { useState } from 'react';
import { ReedLogo } from '../components/ReedLogo';

interface OnboardingScreenProps {
  onComplete: () => void;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  return (
    <div className="min-h-screen w-full bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface flex flex-col justify-between px-5 py-6 max-w-md mx-auto lg:max-w-xl lg:py-12">
      {/* Top Bar: Brand + Skip */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ReedLogo size="sm" />
          <span className="font-headline text-[15px] font-semibold tracking-wider text-light-on-surface dark:text-dark-on-surface">
            REED
          </span>
        </div>
        <button
          type="button"
          onClick={onComplete}
          className="px-3 py-2 min-h-[40px] rounded-[4px] font-label text-[14px] font-semibold text-light-on-surface-variant hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:text-dark-on-surface transition-colors"
        >
          Skip
        </button>
      </header>

      {/* Step Content */}
      <main className="my-auto py-8 animate-reed-enter" key={step}>
        {step === 1 && (
          <section className="flex flex-col gap-6">
            <div className="w-full rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[12px] font-medium text-light-primary dark:text-dark-primary">
                  01 · Prepare
                </span>
                <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                  edit_note
                </span>
              </div>
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 flex flex-col gap-2.5">
                <div className="h-2.5 w-3/4 rounded-[3px] bg-light-on-surface dark:bg-dark-on-surface" />
                <div className="h-2 w-full rounded-[3px] bg-light-outline-variant dark:bg-dark-outline-variant" />
                <div className="h-2 w-5/6 rounded-[3px] bg-light-outline-variant dark:bg-dark-outline-variant" />
                <div className="h-2 w-2/3 rounded-[3px] bg-light-outline-variant dark:bg-dark-outline-variant" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  185 words · 1m 15s
                </span>
                <span className="font-label text-[12px] font-semibold text-light-primary dark:text-dark-primary">
                  Autosaved
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-display text-[30px] leading-[36px] tracking-[-0.5px] font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
                Your words. Your camera. Your flow.
              </h1>
              <p className="font-body text-[16px] leading-[24px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Write or paste your script in seconds and speak naturally on camera without memorizing a single line.
              </p>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="flex flex-col gap-6">
            <div className="w-full rounded-[12px] bg-dark-surface border border-dark-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[12px] font-medium text-dark-primary">
                  02 · Position
                </span>
                <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                  145 WPM
                </span>
              </div>
              <div className="rounded-[8px] bg-dark-surface-container border border-dark-outline-variant p-4 flex flex-col gap-2">
                <p className="font-headline text-[17px] leading-[24px] font-semibold text-dark-on-surface">
                  Keep your focus right beside the lens so every take feels direct and personal.
                </p>
                <p className="font-body text-[14px] leading-[20px] text-dark-on-surface-variant">
                  Upcoming lines stay softly visible below your active reading guide.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-display text-[30px] leading-[36px] tracking-[-0.5px] font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
                Keep your eyes where they belong.
              </h1>
              <p className="font-body text-[16px] leading-[24px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                High-contrast typography and a focused reading band keep your gaze anchored near the camera lens.
              </p>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="flex flex-col gap-5">
            <div className="w-full rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[12px] font-medium text-light-primary dark:text-dark-primary">
                  03 · Perform
                </span>
                <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                  videocam
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-3.5 flex items-start gap-3">
                  <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary mt-0.5" aria-hidden="true">
                    tune
                  </span>
                  <div>
                    <p className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                      Tailored pacing &amp; typography
                    </p>
                    <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      Adjust 60–300 WPM, font weight, spacing, and countdown.
                    </p>
                  </div>
                </div>
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-3.5 flex items-start gap-3">
                  <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary mt-0.5" aria-hidden="true">
                    layers
                  </span>
                  <div>
                    <p className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                      Built for your device
                    </p>
                    <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      Integrated camera studio on iOS; floating overlay preview for Android.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-display text-[30px] leading-[36px] tracking-[-0.5px] font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
                Make every recording effortless.
              </h1>
              <p className="font-body text-[16px] leading-[24px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Fine-tune reading speed, text appearance, and recording modes in seconds before every take.
              </p>
            </div>
          </section>
        )}
      </main>

      {/* Footer: Progress Indicators + Primary CTA */}
      <footer className="flex flex-col gap-4 pt-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2" role="tablist" aria-label="Onboarding steps">
            {([1, 2, 3] as const).map((idx) => (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={step === idx}
                aria-label={`Step ${idx}`}
                onClick={() => setStep(idx)}
                className={`h-2 rounded-full transition-all duration-150 ${
                  step === idx
                    ? 'w-6 bg-light-primary dark:bg-dark-primary'
                    : 'w-2 bg-light-outline-variant dark:bg-dark-outline-variant'
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {step} / 3
          </span>
        </div>

        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3))}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container"
          >
            <span>Continue</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onComplete}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container"
          >
            <span>Get started</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              check
            </span>
          </button>
        )}
      </footer>
    </div>
  );
}
