import React from 'react';
import type { ScreenId } from '../types/reed';
import { useFirebaseAuth } from '../firebase/FirebaseAuthContext';
import { ReedLogo } from './ReedLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  activeTab: 'home' | 'scripts' | 'setup' | 'settings';
  subtitle?: string;
  onNavigate: (screen: ScreenId) => void;
  onQuickCreate?: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: 'home' | 'scripts' | 'setup' | 'settings';
  label: string;
  icon: string;
  target: ScreenId;
}> = [
  { id: 'home', label: 'Home', icon: 'home', target: 'home' },
  { id: 'scripts', label: 'Scripts', icon: 'article', target: 'scripts' },
  { id: 'setup', label: 'Studio', icon: 'smart_display', target: 'setup' },
  { id: 'settings', label: 'Settings', icon: 'settings', target: 'settings' },
];

export function AppShell({ activeTab, subtitle, onNavigate, onQuickCreate, children }: AppShellProps) {
  const { user, signInWithGoogle, isSigningIn } = useFirebaseAuth();
  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface lg:flex">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant px-5 py-6 justify-between">
        <div className="flex flex-col gap-8">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-[4px]"
          >
            <ReedLogo size="md" />
            <div className="flex flex-col">
              <span className="font-headline text-[16px] font-bold tracking-wider text-light-on-surface dark:text-dark-on-surface">
                REED
              </span>
              <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Teleprompter Studio
              </span>
            </div>
          </button>

          <nav aria-label="Sidebar navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onNavigate(item.target)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-[8px] font-label text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    isActive
                      ? 'bg-light-secondary-container text-light-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] ${isActive ? 'material-symbols-filled' : ''}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1">
            <span className="px-3 pb-2 font-label text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Quick Launch
            </span>
            <button
              type="button"
              onClick={() => onNavigate('reading-studio')}
              className="flex items-center gap-3 px-3 py-2 rounded-[8px] font-body text-[13px] text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container dark:hover:text-dark-on-surface whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">play_arrow</span>
              <span>Reading Studio</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('live-translate')}
              className="flex items-center gap-3 px-3 py-2 rounded-[8px] font-body text-[13px] text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container dark:hover:text-dark-on-surface whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">translate</span>
              <span>Live translation</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ios-camera')}
              className="flex items-center gap-3 px-3 py-2 rounded-[8px] font-body text-[13px] text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container dark:hover:text-dark-on-surface whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">videocam</span>
              <span>iOS Camera Studio</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('android-floating')}
              className="flex items-center gap-3 px-3 py-2 rounded-[8px] font-body text-[13px] text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container dark:hover:text-dark-on-surface whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">picture_in_picture_alt</span>
              <span>Android Overlay</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {onQuickCreate && (
            <button
              type="button"
              onClick={onQuickCreate}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              <span>New script</span>
            </button>
          )}
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="w-full inline-flex items-center gap-2 px-3 py-2 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container font-body text-[12px] transition-colors truncate"
            >
              <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true">
                cloud_done
              </span>
              <span className="truncate">{user.displayName || user.email}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => void signInWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">account_circle</span>
              <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
            </button>
          )}
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={() => onNavigate('pro')}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary hover:bg-light-secondary-container/60 dark:hover:bg-dark-primary-container/40 font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">workspace_premium</span>
            <span>REED Pro</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[4px] text-light-on-surface-variant hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:text-dark-on-surface font-body text-[12px] transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">help_outline</span>
            <span>View tour</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header (mirrors Stitch shared app shell header) */}
        <header className="lg:hidden flex items-center justify-between px-5 pt-5 pb-3 max-w-md w-full mx-auto">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left min-h-[44px]"
          >
            <ReedLogo size="md" />
            <div className="flex flex-col">
              <span className="font-headline text-[15px] font-semibold tracking-wider text-light-on-surface dark:text-dark-on-surface leading-tight">
                REED
              </span>
              {subtitle && (
                <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-tight">
                  {subtitle}
                </span>
              )}
            </div>
          </button>
          <button
            type="button"
            aria-label="Settings"
            onClick={() => onNavigate('settings')}
            className={`inline-flex items-center justify-center w-11 h-11 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors ${
              activeTab === 'settings'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[20px] ${activeTab === 'settings' ? 'material-symbols-filled' : ''}`}
              aria-hidden="true"
            >
              settings
            </span>
          </button>
        </header>

        {/* Scrollable Screen Content */}
        <main className="flex-1 w-full max-w-md mx-auto px-5 pb-28 lg:max-w-5xl lg:px-10 lg:py-10 lg:pb-12">
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Primary navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant px-4 py-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] z-30"
        >
          <div className="grid grid-cols-4 gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onNavigate(item.target)}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-[6px] transition-colors ${
                    isActive
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[22px] ${isActive ? 'material-symbols-filled' : ''}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="font-label text-[11px] font-semibold tracking-[0.2px]">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
