import React, { useEffect } from 'react';
import { ReedLogo } from '../components/ReedLogo';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onFinish();
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <div
      onClick={onFinish}
      className="min-h-screen w-full bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface flex flex-col justify-between px-5 py-10 cursor-pointer select-none"
    >
      <div aria-hidden="true" className="h-6" />

      <section className="flex flex-col items-center text-center gap-4 animate-reed-enter">
        <ReedLogo size="lg" withDot />
        <div className="flex flex-col items-center gap-1">
          <h1 className="font-display text-[32px] leading-[38px] font-bold tracking-[0.18em] text-light-on-surface dark:text-dark-on-surface">
            REED
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Prepare. Position. Perform.
          </p>
        </div>
      </section>

      <footer className="flex flex-col items-center gap-3 pb-4">
        <div className="w-32 h-1 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
          <div className="w-2/3 h-full bg-light-primary dark:bg-dark-primary rounded-full animate-reed-progress" />
        </div>
        <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          Loading workspace
        </span>
      </footer>
    </div>
  );
}
