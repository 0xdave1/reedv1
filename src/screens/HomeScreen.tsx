import React, { useState, useEffect, useRef } from 'react';
import { AppShell } from '../components/AppShell';
import type { ScreenId, Script } from '../types/reed';
import { countWords, estimateSeconds, formatDuration } from '../types/reed';

interface HomeScreenProps {
  scripts: Script[];
  wpm: number;
  onNavigate: (screen: ScreenId) => void;
  onCreateScript: () => void;
  onEditScript: (id: string) => void;
  onOpenStudio: (id: string) => void;
  onDuplicateScript: (id: string) => void;
  onDeleteScript: (id: string) => void;
}

export function HomeScreen({
  scripts,
  wpm,
  onNavigate,
  onCreateScript,
  onEditScript,
  onOpenStudio,
  onDuplicateScript,
  onDeleteScript,
}: HomeScreenProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const recentScripts = scripts.slice(0, 3);
  const showEmpty = scripts.length === 0;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    }
    if (openMenuId) {
      document.addEventListener('mousedown', handleOutside);
      return () => document.removeEventListener('mousedown', handleOutside);
    }
  }, [openMenuId]);

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Good morning' : greetingHour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <AppShell
      activeTab="home"
      subtitle={greeting}
      onNavigate={onNavigate}
      onQuickCreate={onCreateScript}
    >
      <div className="flex flex-col gap-8 lg:gap-10">
        {/* Hero Action Section */}
        <section className="flex flex-col gap-5 pt-2 lg:flex-row lg:items-end lg:justify-between lg:border-b lg:border-light-outline-variant lg:dark:border-dark-outline-variant lg:pb-8">
          <div className="flex flex-col gap-1.5 max-w-xl">
            <p className="hidden lg:block font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {greeting}
            </p>
            <h1 className="font-display text-[30px] leading-[36px] lg:text-[40px] lg:leading-[46px] tracking-[-0.5px] lg:tracking-[-0.75px] font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              Ready when you are.
            </h1>
            <p className="font-body text-[14px] lg:text-[16px] leading-[22px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Write a new script or jump straight into your reading studio.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onCreateScript}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              <span>Create new script</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('setup')}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[4px] bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-[14px] font-semibold transition-colors hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">play_circle</span>
              <span>Open Studio</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('live-translate')}
              className="lg:hidden sm:col-span-2 min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[4px] bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant font-label text-[14px] font-semibold transition-colors hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">translate</span>
              <span>Live translation</span>
            </button>
          </div>
        </section>

        {/* Recent Scripts */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Recent scripts
            </h2>
            {scripts.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('scripts')}
                className="font-label text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
              >
                View all ({scripts.length})
              </button>
            )}
          </div>

          {!showEmpty ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 lg:gap-4" ref={menuRef}>
              {recentScripts.map((script) => {
                const words = countWords(script.body);
                const est = formatDuration(estimateSeconds(words, wpm));
                const isMenuOpen = openMenuId === script.id;

                return (
                  <article
                    key={script.id}
                    className="relative bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 flex flex-col justify-between gap-2.5 transition-colors hover:border-light-outline dark:hover:border-dark-outline"
                  >
                    <header className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenStudio(script.id)}
                        className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-[4px]"
                      >
                        <h3 className="font-title text-[15px] leading-[20px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                          {script.title}
                        </h3>
                        <p className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums mt-1">
                          {words} words · {est} · {script.updatedAtLabel}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={`Script options for ${script.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(isMenuOpen ? null : script.id);
                        }}
                        className="w-9 h-9 -mr-1 -mt-1 inline-flex items-center justify-center rounded-[4px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high shrink-0"
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          more_vert
                        </span>
                      </button>
                    </header>

                    <button
                      type="button"
                      onClick={() => onEditScript(script.id)}
                      className="text-left focus-visible:outline-none"
                    >
                      <p className="font-body text-[14px] leading-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                        {script.body || 'Empty draft — tap to start writing.'}
                      </p>
                    </button>

                    {isMenuOpen && (
                      <div className="absolute right-4 top-12 z-20 w-44 rounded-[8px] bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-lg py-1">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onOpenStudio(script.id);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-left font-body text-[14px] text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">play_arrow</span>
                          <span>Open Studio</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onEditScript(script.id);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-left font-body text-[14px] text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onDuplicateScript(script.id);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-left font-body text-[14px] text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">content_copy</span>
                          <span>Duplicate</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onDeleteScript(script.id);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-left font-body text-[14px] text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container/40"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-8 flex flex-col items-center text-center gap-3.5">
              <div className="w-12 h-12 rounded-[6px] bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-primary dark:text-dark-primary">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">description</span>
              </div>
              <div className="flex flex-col gap-1 max-w-sm">
                <h3 className="font-title text-[17px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  No scripts yet
                </h3>
                <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Draft your first script or paste an outline to see estimated reading time and launch Studio.
                </p>
              </div>
              <button
                type="button"
                onClick={onCreateScript}
                className="min-h-[44px] px-5 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container"
              >
                Create your first script
              </button>
            </div>
          )}
        </section>

        {/* Desktop quick studio modes strip (gives balanced visual presence on wide viewports) */}
        <section className="hidden lg:grid lg:grid-cols-4 gap-4 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={() => onNavigate('reading-studio')}
            className="mt-4 text-left bg-dark-surface text-dark-on-surface rounded-[10px] p-5 border border-dark-outline-variant hover:border-dark-primary transition-colors flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="material-symbols-outlined text-[22px] text-dark-primary" aria-hidden="true">
                smart_display
              </span>
              <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                {wpm} WPM
              </span>
            </div>
            <p className="font-title text-[15px] font-semibold">Reading Studio</p>
            <p className="font-body text-[13px] text-dark-on-surface-variant">
              Full-screen dark prompter with adaptive focus guide and live pacing controls.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('live-translate')}
            className="mt-4 text-left bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-[10px] p-5 border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="material-symbols-outlined text-[22px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                translate
              </span>
              <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Real-time
              </span>
            </div>
            <p className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Live translation
            </p>
            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Stream speech-to-speech translation with dual live transcripts and voice mirroring.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('ios-camera')}
            className="mt-4 text-left bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-[10px] p-5 border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="material-symbols-outlined text-[22px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                videocam
              </span>
              <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Integrated
              </span>
            </div>
            <p className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              iOS Camera Studio
            </p>
            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Record directly beside your script positioned right beneath the camera lens.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('android-floating')}
            className="mt-4 text-left bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-[10px] p-5 border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="material-symbols-outlined text-[22px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                picture_in_picture_alt
              </span>
              <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Overlay
              </span>
            </div>
            <p className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Android Floating Teleprompter
            </p>
            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Draggable translucent overlay designed to float over any host camera app.
            </p>
          </button>
        </section>
      </div>
    </AppShell>
  );
}
