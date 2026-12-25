import React from 'react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-4 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-light-on-surface text-light-surface dark:bg-dark-surface-container-high dark:text-dark-on-surface border border-light-outline-variant/40 dark:border-dark-outline-variant shadow-lg font-body text-[12px] whitespace-nowrap"
    >
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
        cloud_off
      </span>
      <span>Offline — changes are saved locally</span>
    </div>
  );
}
