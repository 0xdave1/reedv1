import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'settings';
}

export function PWAInstallButton({ variant = 'sidebar' }: PWAInstallButtonProps) {
  const { canPromptInstall, isInstalled, isDesktopApp, promptInstall } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);

  if (isInstalled || isDesktopApp) return null;

  const handleClick = async () => {
    if (canPromptInstall) {
      await promptInstall();
    } else {
      setShowInstructions(true);
    }
  };

  const buttonClasses =
    variant === 'sidebar'
      ? 'w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0'
      : 'min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13px] font-semibold hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container transition-colors whitespace-nowrap shrink-0';

  if (variant === 'sidebar' && !canPromptInstall) {
    return null;
  }

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClasses}>
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          install_desktop
        </span>
        <span>Install app</span>
      </button>

      {showInstructions && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-light-on-surface/40 backdrop-blur-[2px]"
          onClick={() => setShowInstructions(false)}
        >
          <div
            className="w-full max-w-sm rounded-[12px] bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-6 shadow-xl flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-title text-[17px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Install REED
            </h2>
            <p className="font-body text-[14px] leading-[21px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              On Windows or macOS in Chrome or Edge, click the install icon in the address bar. On macOS Safari, choose File → Add to Dock.
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="min-h-[40px] px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13px] font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
