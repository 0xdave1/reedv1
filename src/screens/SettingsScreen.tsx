import React, { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { useFirebaseAuth } from '../firebase/FirebaseAuthContext';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { SyncStatus } from '../store/useReedStore';
import type {
  CountdownOption,
  FontFamilyOption,
  FontWeightOption,
  LineSpacingOption,
  OverlayWindowSize,
  ScreenId,
  StudioSettings,
  TextAlignment,
  TextColorOption,
} from '../types/reed';

interface SettingsScreenProps {
  settings: StudioSettings;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onNavigate: (screen: ScreenId) => void;
  onCreateScript: () => void;
  onResetSettings: () => void;
  syncStatus: SyncStatus;
  syncError: string | null;
  quotaUrl: string | null;
}

const TEXT_COLOR_LABELS: Record<TextColorOption, string> = {
  white: 'Pure white',
  cream: 'Warm cream',
  amber: 'Studio amber',
};

const TEXT_COLOR_DOT: Record<TextColorOption, string> = {
  white: 'bg-light-surface-container-lowest border border-light-outline-variant',
  cream: 'bg-light-secondary-container border border-light-outline-variant',
  amber: 'bg-accent border border-light-outline-variant',
};

export function SettingsScreen({
  settings,
  onUpdateSettings,
  onNavigate,
  onCreateScript,
  onResetSettings,
  syncStatus,
  syncError,
  quotaUrl,
}: SettingsScreenProps) {
  const { user, isSigningIn, authError, signInWithGoogle, signOutUser } = useFirebaseAuth();
  const { isDesktopApp, isInstalled } = usePWAInstall();
  const [infoModal, setInfoModal] = useState<'privacy' | 'help' | null>(null);
  const [resetDone, setResetDone] = useState(false);
  const modKey =
    typeof window !== 'undefined' && window.reedDesktop?.platform === 'darwin'
      ? 'Cmd+Shift'
      : 'Ctrl+Shift';

  const syncLabel =
    syncStatus === 'syncing'
      ? 'Syncing…'
      : syncStatus === 'synced'
      ? 'Synced to cloud'
      : syncStatus === 'error'
      ? 'Sync error'
      : 'Local only';

  return (
    <AppShell
      activeTab="settings"
      onNavigate={onNavigate}
      onQuickCreate={onCreateScript}
    >
      <div className="flex flex-col gap-6">
        <section className="pt-1">
          <h1 className="font-headline text-[24px] lg:text-[32px] leading-[30px] lg:leading-[38px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Settings
          </h1>
        </section>

        {/* Account & Cloud Sync */}
        <section className="flex flex-col gap-2">
          <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Account &amp; cloud sync
          </h2>
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {user ? (
              <>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <p className="font-title text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {user.displayName || user.email}
                  </p>
                  <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {user.email} · {syncLabel}
                  </p>
                  {syncError && (
                    <p className="font-body text-[12px] text-light-error dark:text-dark-error mt-1">
                      {syncError}{' '}
                      {quotaUrl && (
                        <a
                          href={quotaUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="underline font-semibold"
                        >
                          View quota
                        </a>
                      )}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="min-h-[38px] px-4 py-1.5 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high shrink-0"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-0.5">
                  <p className="font-title text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Sync scripts across devices
                  </p>
                  <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Sign in with Google to back up your scripts and studio preferences.
                  </p>
                  {authError && (
                    <p className="font-body text-[12px] text-light-error dark:text-dark-error mt-1">
                      {authError}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void signInWithGoogle()}
                  className="min-h-[40px] px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13px] font-semibold hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container disabled:opacity-50 shrink-0 whitespace-nowrap"
                >
                  {isSigningIn ? 'Signing in…' : 'Sign in with Google'}
                </button>
              </>
            )}
          </div>
        </section>

        {/* REED Pro */}
        <section className="flex flex-col gap-2">
          <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Subscription
          </h2>
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-col gap-0.5 min-w-0">
              <p className="font-title text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                REED Pro
              </p>
              <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Unlimited floating teleprompter usage, unlimited saved scripts, and all available Pro features. ₦3,000/month or ₦25,000/year.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pro')}
              className="min-h-[40px] px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13px] font-semibold hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container shrink-0 whitespace-nowrap"
            >
              View plans
            </button>
          </div>
        </section>

        {/* Desktop & App */}
        <section className="flex flex-col gap-2">
          <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Desktop &amp; app
          </h2>
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {isDesktopApp ? (
              <div className="flex flex-col gap-1">
                <p className="font-title text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Running REED Desktop
                </p>
                <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Global shortcuts: {modKey}+H show/hide floating prompter · {modKey}+Space play/pause · {modKey}+R restart · {modKey}+Up/Down adjust speed.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-0.5">
                  <p className="font-title text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isInstalled ? 'Installed on this device' : 'Windows & macOS desktop'}
                  </p>
                  <p className="font-body text-[12px] leading-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isInstalled
                      ? 'In Chrome or Edge, use Float over desktop in Setup or Reading Studio to keep scripts above your laptop camera and video apps. For translucency, click-through mode, and global hotkeys, build the native app in desktop/.'
                      : 'Use Float over desktop in Chrome or Edge to pop scripts out above your laptop camera and other apps. Install for offline use, or build the native Windows (.exe) and macOS (.dmg) app from desktop/ for translucency and global shortcuts.'}
                  </p>
                </div>
                <PWAInstallButton variant="settings" />
              </>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Reading Preferences */}
          <section className="flex flex-col gap-2">
            <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Reading preferences
            </h2>
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              <div className="flex items-center justify-between px-4 py-3.5 gap-3">
                <label htmlFor="set-wpm" className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Default WPM
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease default WPM"
                    onClick={() => onUpdateSettings({ wpm: Math.max(60, settings.wpm - 5) })}
                    className="w-7 h-7 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-[13px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                  >
                    −
                  </button>
                  <span id="set-wpm" className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums min-w-[58px] text-center">
                    {settings.wpm} WPM
                  </span>
                  <button
                    type="button"
                    aria-label="Increase default WPM"
                    onClick={() => onUpdateSettings({ wpm: Math.min(300, settings.wpm + 5) })}
                    className="w-7 h-7 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-[13px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 gap-3">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Default font size
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease default font size"
                    onClick={() => onUpdateSettings({ fontSize: Math.max(20, settings.fontSize - 2) })}
                    className="w-7 h-7 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-[13px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                  >
                    −
                  </button>
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums min-w-[40px] text-center">
                    {settings.fontSize}px
                  </span>
                  <button
                    type="button"
                    aria-label="Increase default font size"
                    onClick={() => onUpdateSettings({ fontSize: Math.min(48, settings.fontSize + 2) })}
                    className="w-7 h-7 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-[13px] hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between px-4 py-3 gap-3">
                <label htmlFor="set-family" className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Font family
                </label>
                <select
                  id="set-family"
                  value={settings.fontFamily}
                  onChange={(e) => onUpdateSettings({ fontFamily: e.target.value as FontFamilyOption })}
                  className="bg-transparent border-0 text-right font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant focus:outline-none cursor-pointer"
                >
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Inter">Inter</option>
                  <option value="JetBrains Mono">JetBrains Mono</option>
                </select>
              </div>

              <div className="flex items-center justify-between px-4 py-3 gap-3">
                <label htmlFor="set-weight" className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Font weight
                </label>
                <select
                  id="set-weight"
                  value={settings.fontWeight}
                  onChange={(e) => onUpdateSettings({ fontWeight: Number(e.target.value) as FontWeightOption })}
                  className="bg-transparent border-0 text-right font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant focus:outline-none cursor-pointer"
                >
                  <option value={400}>Regular (400)</option>
                  <option value={500}>Medium (500)</option>
                  <option value={600}>Semibold (600)</option>
                </select>
              </div>

              <div className="flex items-center justify-between px-4 py-3 gap-3">
                <label htmlFor="set-align" className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Text alignment
                </label>
                <select
                  id="set-align"
                  value={settings.textAlign}
                  onChange={(e) => onUpdateSettings({ textAlign: e.target.value as TextAlignment })}
                  className="bg-transparent border-0 text-right font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant focus:outline-none cursor-pointer"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>

              <div className="flex items-center justify-between px-4 py-3 gap-3">
                <label htmlFor="set-spacing" className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Line spacing
                </label>
                <select
                  id="set-spacing"
                  value={settings.lineSpacing}
                  onChange={(e) => onUpdateSettings({ lineSpacing: Number(e.target.value) as LineSpacingOption })}
                  className="bg-transparent border-0 text-right font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant focus:outline-none cursor-pointer tabular-nums"
                >
                  <option value={1.3}>1.3x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={1.8}>1.8x</option>
                </select>
              </div>
            </div>
          </section>

          {/* Display */}
          <section className="flex flex-col gap-2">
            <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Display
            </h2>
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              <div className="flex items-center justify-between px-4 py-3.5 gap-3">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Text color
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const order: TextColorOption[] = ['white', 'cream', 'amber'];
                    const next = order[(order.indexOf(settings.textColor) + 1) % order.length];
                    onUpdateSettings({ textColor: next });
                  }}
                  className="inline-flex items-center gap-2 font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
                >
                  <span className={`w-3.5 h-3.5 rounded-full ${TEXT_COLOR_DOT[settings.textColor]}`} />
                  <span>{TEXT_COLOR_LABELS[settings.textColor]}</span>
                </button>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 gap-3">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Background opacity
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease background opacity"
                    onClick={() => onUpdateSettings({ bgTransparency: Math.max(15, settings.bgTransparency - 5) })}
                    className="w-7 h-7 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-[13px]"
                  >
                    −
                  </button>
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums min-w-[38px] text-center">
                    {settings.bgTransparency}%
                  </span>
                  <button
                    type="button"
                    aria-label="Increase background opacity"
                    onClick={() => onUpdateSettings({ bgTransparency: Math.min(100, settings.bgTransparency + 5) })}
                    className="w-7 h-7 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-[13px]"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 gap-3">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Mirroring
                </span>
                <ToggleSwitch
                  checked={settings.mirrorText}
                  onChange={(val) => onUpdateSettings({ mirrorText: val })}
                  ariaLabel="Mirroring"
                />
              </div>

              <div className="flex items-center justify-between px-4 py-3 gap-3">
                <label htmlFor="set-window" className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Default window size
                </label>
                <select
                  id="set-window"
                  value={settings.defaultWindowSize}
                  onChange={(e) => onUpdateSettings({ defaultWindowSize: e.target.value as OverlayWindowSize })}
                  className="bg-transparent border-0 text-right font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant focus:outline-none cursor-pointer"
                >
                  <option value="Compact (Android)">Compact (Android)</option>
                  <option value="Standard (Android)">Standard (Android)</option>
                  <option value="Wide (Android)">Wide (Android)</option>
                </select>
              </div>
            </div>
          </section>

          {/* Playback */}
          <section className="flex flex-col gap-2">
            <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Playback
            </h2>
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              <div className="flex items-center justify-between px-4 py-3 gap-3">
                <label htmlFor="set-countdown" className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Countdown
                </label>
                <select
                  id="set-countdown"
                  value={settings.countdown}
                  onChange={(e) => onUpdateSettings({ countdown: Number(e.target.value) as CountdownOption })}
                  className="bg-transparent border-0 text-right font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant focus:outline-none cursor-pointer tabular-nums"
                >
                  <option value={0}>None</option>
                  <option value={3}>3 seconds</option>
                  <option value={5}>5 seconds</option>
                  <option value={10}>10 seconds</option>
                </select>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 gap-3">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Remember reading position
                </span>
                <ToggleSwitch
                  checked={settings.rememberPosition}
                  onChange={(val) => onUpdateSettings({ rememberPosition: val })}
                  ariaLabel="Remember reading position"
                />
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 gap-3">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Auto-start after countdown
                </span>
                <ToggleSwitch
                  checked={settings.autoStartAfterCountdown}
                  onChange={(val) => onUpdateSettings({ autoStartAfterCountdown: val })}
                  ariaLabel="Auto-start after countdown"
                />
              </div>
            </div>
          </section>

          {/* General */}
          <section className="flex flex-col gap-2">
            <h2 className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              General
            </h2>
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              <div className="flex items-center justify-between px-4 py-3.5 gap-3">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Appearance
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      appearance: settings.appearance === 'light' ? 'dark' : 'light',
                    })
                  }
                  className="font-body text-[13px] text-light-primary dark:text-dark-primary font-medium hover:underline"
                >
                  {settings.appearance === 'light' ? 'Light (Dark Studio)' : 'Dark mode'}
                </button>
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 gap-3">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Haptic feedback
                </span>
                <ToggleSwitch
                  checked={settings.hapticFeedback}
                  onChange={(val) => onUpdateSettings({ hapticFeedback: val })}
                  ariaLabel="Haptic feedback"
                />
              </div>

              <div className="flex items-center justify-between px-4 py-3.5 gap-3">
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  About REED
                </span>
                <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  1.0.0
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  onResetSettings();
                  setResetDone(true);
                  window.setTimeout(() => setResetDone(false), 2000);
                }}
                className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
              >
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Reset preferences
                </span>
                <span className="font-label text-[12px] font-semibold text-light-primary dark:text-dark-primary">
                  {resetDone ? 'Reset' : 'Restore defaults'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setInfoModal('privacy')}
                className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
              >
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Privacy policy
                </span>
                <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                  chevron_right
                </span>
              </button>

              <button
                type="button"
                onClick={() => setInfoModal('help')}
                className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
              >
                <span className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface">
                  Help &amp; support
                </span>
                <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Privacy / Help Info Modal */}
      {infoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-light-on-surface/40 backdrop-blur-[2px]"
          onClick={() => setInfoModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-[12px] bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-6 shadow-xl flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-title text-[17px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              {infoModal === 'privacy' ? 'Privacy policy' : 'Help & support'}
            </h2>
            <p className="font-body text-[14px] leading-[21px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {infoModal === 'privacy'
                ? 'When signed out, scripts and preferences stay strictly in this browser. When signed in with Google, scripts and preferences sync privately to your Firebase account. Video recordings are never uploaded and always remain local on your device.'
                : 'In Reading Studio, press Space to play or pause, R to restart, Escape to return to Setup, and the Up/Down arrow keys to fine-tune WPM speed live.'}
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="min-h-[40px] px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[13px] font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
