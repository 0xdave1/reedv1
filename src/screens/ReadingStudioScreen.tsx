import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDesktopPrompter } from '../hooks/useDesktopPrompter';
import type { ScreenId, Script, StudioSettings } from '../types/reed';
import { countWords, estimateSeconds, formatDuration } from '../types/reed';

interface ReadingStudioScreenProps {
  script: Script | null;
  settings: StudioSettings;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onUpdateProgress: (scriptId: string, progress: number) => void;
  onNavigate: (screen: ScreenId) => void;
  onCreateScript: () => void;
}

type StudioState = 'ready' | 'countdown' | 'playing' | 'paused' | 'completed';

const TEXT_COLOR_CLASS: Record<StudioSettings['textColor'], string> = {
  white: 'text-dark-on-surface',
  cream: 'text-[#E8E3D5]',
  amber: 'text-dark-tertiary',
};

export function ReadingStudioScreen({
  script,
  settings,
  onUpdateSettings,
  onUpdateProgress,
  onNavigate,
  onCreateScript,
}: ReadingStudioScreenProps) {
  const [studioState, setStudioState] = useState<StudioState>('ready');
  const [showControls, setShowControls] = useState(true);
  const [countdownNum, setCountdownNum] = useState<number>(settings.countdown || 3);
  const [progress, setProgress] = useState<number>(
    settings.rememberPosition && script?.lastProgress ? script.lastProgress : 0
  );
  const [elapsedSec, setElapsedSec] = useState(0);
  const { isFloatingOpen, floatError, clearFloatError, toggleFloatingPrompter } =
    useDesktopPrompter(script, settings, onUpdateSettings);

  const paragraphs = useMemo(() => {
    const raw = script?.body?.trim() ?? '';
    if (!raw) return [];
    return raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }, [script]);

  const hasScriptContent = paragraphs.length > 0;
  const totalWords = useMemo(() => countWords(paragraphs.join(' ')), [paragraphs]);
  const estimatedTotalSec = Math.max(4, estimateSeconds(totalWords, settings.wpm));
  const activeParagraphIdx = hasScriptContent
    ? Math.min(paragraphs.length - 1, Math.floor(progress * paragraphs.length))
    : 0;

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const progressRef = useRef<number>(progress);
  progressRef.current = progress;
  const scriptIdRef = useRef<string | null>(script?.id ?? null);
  scriptIdRef.current = script?.id ?? null;
  const rememberRef = useRef<boolean>(settings.rememberPosition);
  rememberRef.current = settings.rememberPosition;
  const onUpdateProgressRef = useRef(onUpdateProgress);
  onUpdateProgressRef.current = onUpdateProgress;

  // Smooth countdown timer
  useEffect(() => {
    if (studioState !== 'countdown') return;
    const startValue = settings.countdown > 0 ? settings.countdown : 3;
    let remaining = startValue;
    setCountdownNum(remaining);

    const interval = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(interval);
        setCountdownNum(0);
        setStudioState(settings.autoStartAfterCountdown ? 'playing' : 'ready');
      } else {
        setCountdownNum(remaining);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [studioState, settings.countdown, settings.autoStartAfterCountdown]);

  // Smooth teleprompter auto-advance engine
  useEffect(() => {
    if (studioState !== 'playing') {
      lastFrameRef.current = null;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    function step(timestamp: number) {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = timestamp;
      }
      const deltaSec = (timestamp - lastFrameRef.current) / 1000;
      lastFrameRef.current = timestamp;

      setElapsedSec((prev) => prev + deltaSec);
      const next = progressRef.current + deltaSec / estimatedTotalSec;
      if (next >= 1) {
        progressRef.current = 1;
        setProgress(1);
        setStudioState('completed');
        if (scriptIdRef.current) {
          onUpdateProgressRef.current(scriptIdRef.current, 0);
        }
        return;
      }
      progressRef.current = next;
      setProgress(next);
      rafRef.current = requestAnimationFrame(step);
    }

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [studioState, estimatedTotalSec]);

  // Persist reading position only when entering paused state
  useEffect(() => {
    if (studioState === 'paused' && scriptIdRef.current && rememberRef.current) {
      onUpdateProgressRef.current(scriptIdRef.current, progressRef.current);
    }
  }, [studioState]);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!hasScriptContent) return;
        setStudioState((curr) => (curr === 'playing' ? 'paused' : 'playing'));
      } else if (e.key === 'r' || e.key === 'R') {
        setProgress(0);
        setElapsedSec(0);
        setStudioState('ready');
      } else if (e.key === 'Escape') {
        onNavigate('setup');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onUpdateSettings({ wpm: Math.min(300, settings.wpm + 5) });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onUpdateSettings({ wpm: Math.max(60, settings.wpm - 5) });
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onNavigate, onUpdateSettings, settings.wpm, hasScriptContent]);

  function handlePlayPause() {
    if (!hasScriptContent) return;
    if (studioState === 'playing') {
      setStudioState('paused');
    } else if (studioState === 'completed') {
      setProgress(0);
      setElapsedSec(0);
      setStudioState(settings.countdown > 0 ? 'countdown' : 'playing');
    } else if (studioState === 'ready' && settings.countdown > 0 && progress === 0) {
      setStudioState('countdown');
    } else {
      setStudioState('playing');
    }
  }

  function handleRestart() {
    setProgress(0);
    setElapsedSec(0);
    setStudioState('ready');
  }

  const alignClass =
    settings.textAlign === 'center'
      ? 'text-center'
      : settings.textAlign === 'right'
      ? 'text-right'
      : 'text-left';

  const statusLabel = studioState.charAt(0).toUpperCase() + studioState.slice(1);
  const progressPct = Math.round(progress * 100);

  return (
    <div className="min-h-screen w-full bg-dark-surface text-dark-on-surface flex flex-col justify-between">
      {/* Minimal Top Bar */}
      <header className="w-full max-w-md lg:max-w-4xl mx-auto flex items-center justify-between px-5 lg:px-8 pt-5 pb-3 z-20">
        <button
          type="button"
          aria-label="Close Reading Studio"
          onClick={() => onNavigate('setup')}
          className="w-10 h-10 inline-flex items-center justify-center rounded-[4px] bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
        </button>

        <div className="flex items-center gap-4">
          <span className="font-mono text-[13px] text-dark-primary tabular-nums">
            {settings.wpm} WPM
          </span>
          <span className="font-mono text-[13px] text-dark-on-surface-variant tabular-nums">
            {progressPct}%
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={isFloatingOpen ? 'Close floating window' : 'Float over desktop'}
            title={isFloatingOpen ? 'Close floating window' : 'Float over laptop camera & apps'}
            onClick={() => void toggleFloatingPrompter()}
            className={`w-10 h-10 inline-flex items-center justify-center rounded-[4px] border transition-colors ${
              isFloatingOpen
                ? 'bg-dark-primary-container border-dark-primary text-dark-on-primary-container'
                : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">open_in_new</span>
          </button>

          <button
            type="button"
            aria-label="Toggle studio controls"
            onClick={() => setShowControls((v) => !v)}
            className={`w-10 h-10 inline-flex items-center justify-center rounded-[4px] border transition-colors ${
              showControls
                ? 'bg-dark-primary-container border-dark-primary text-dark-on-primary-container'
                : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">tune</span>
          </button>
        </div>
      </header>

      {floatError && (
        <div
          role="alert"
          className="w-full max-w-md lg:max-w-4xl mx-auto px-5 lg:px-8 pb-2"
        >
          <div className="flex items-start justify-between gap-3 px-4 py-2.5 rounded-[8px] border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface">
            <p className="font-body text-[12px] leading-[18px]">{floatError}</p>
            <button
              type="button"
              onClick={clearFloatError}
              aria-label="Dismiss message"
              className="shrink-0 text-dark-on-surface-variant hover:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
            </button>
          </div>
        </div>
      )}

      {/* Thin Reading Progress Track */}
      <div className="w-full max-w-md lg:max-w-4xl mx-auto px-5 lg:px-8">
        <div
          className="w-full h-1.5 bg-dark-surface-container-high rounded-full overflow-hidden cursor-pointer"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            setProgress(ratio);
            if (studioState === 'completed') setStudioState('paused');
          }}
        >
          <div
            className="h-full bg-dark-primary rounded-full transition-all duration-100"
            style={{ width: `${Math.max(2, progressPct)}%` }}
          />
        </div>
      </div>

      {/* Main Teleprompter Reading Canvas */}
      <main
        className={`flex-1 w-full mx-auto flex flex-col justify-center px-5 lg:px-8 py-8 overflow-hidden ${
          hasScriptContent ? 'cursor-pointer' : ''
        }`}
        style={{
          maxWidth: `${Math.max(380, Math.round(920 * (settings.readingWidth / 100)))}px`,
        }}
        onClick={() => {
          if (hasScriptContent && (studioState === 'playing' || studioState === 'paused' || studioState === 'ready')) {
            handlePlayPause();
          }
        }}
      >
        {!hasScriptContent && (
          <div className="flex flex-col items-center justify-center text-center gap-4 py-12">
            <div className="w-12 h-12 rounded-[6px] bg-dark-surface-container border border-dark-outline-variant flex items-center justify-center text-dark-primary">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">description</span>
            </div>
            <div className="flex flex-col gap-1 max-w-sm">
              <h1 className="font-headline text-[20px] font-semibold text-dark-on-surface">
                No script loaded
              </h1>
              <p className="font-body text-[14px] text-dark-on-surface-variant">
                Write or select a script with text before starting the teleprompter.
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap justify-center">
              <button
                type="button"
                onClick={onCreateScript}
                className="min-h-[44px] px-5 py-2.5 rounded-[4px] bg-dark-primary text-dark-on-primary font-label text-[14px] font-semibold"
              >
                Create script
              </button>
              <button
                type="button"
                onClick={() => onNavigate(script ? 'editor' : 'scripts')}
                className="min-h-[44px] px-5 py-2.5 rounded-[4px] border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface font-label text-[14px] font-semibold"
              >
                {script ? 'Edit script' : 'Open library'}
              </button>
            </div>
          </div>
        )}

        {hasScriptContent && studioState === 'countdown' && (
          <div className="flex flex-col items-center justify-center text-center gap-3 py-12 animate-reed-enter">
            <span className="font-label text-[12px] font-semibold text-dark-on-surface-variant tracking-[0.14em] uppercase">
              Starting in
            </span>
            <span className="font-mono text-[84px] leading-none font-semibold text-dark-primary tabular-nums">
              {countdownNum}
            </span>
            <p className="font-body text-[14px] text-dark-on-surface-variant">
              Look at the camera lens
            </p>
          </div>
        )}

        {hasScriptContent && studioState === 'completed' && (
          <div
            className="flex flex-col items-center justify-center text-center gap-5 py-12 animate-reed-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-full bg-dark-primary-container flex items-center justify-center text-dark-on-primary-container">
              <span className="material-symbols-outlined text-[28px]" aria-hidden="true">check</span>
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-[22px] font-semibold text-dark-on-surface">
                Script complete
              </h1>
              <p className="font-mono text-[13px] text-dark-on-surface-variant tabular-nums">
                {totalWords} words read in {formatDuration(elapsedSec || estimatedTotalSec)} · {settings.wpm} WPM avg
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[44px] px-5 py-2.5 rounded-[4px] bg-dark-primary text-dark-on-primary font-label text-[14px] font-semibold"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={() => onNavigate('setup')}
                className="min-h-[44px] px-5 py-2.5 rounded-[4px] border border-dark-outline-variant bg-dark-surface-container text-dark-on-surface font-label text-[14px] font-semibold"
              >
                Adjust setup
              </button>
            </div>
          </div>
        )}

        {hasScriptContent && studioState !== 'countdown' && studioState !== 'completed' && (
          <div
            className={`flex flex-col gap-6 transition-transform duration-300 ease-out ${alignClass}`}
            style={{
              fontFamily: `"${settings.fontFamily}", sans-serif`,
              fontWeight: settings.fontWeight,
              lineHeight: settings.lineSpacing,
              transform: settings.mirrorText ? 'scaleX(-1)' : undefined,
            }}
          >
            {paragraphs.map((text, idx) => {
              const distance = idx - activeParagraphIdx;
              if (distance < -1 || distance > 2) return null;

              const isCurrent = distance === 0;
              const isPast = distance < 0;

              return (
                <div
                  key={idx}
                  className={`transition-all duration-300 rounded-[8px] ${
                    isCurrent
                      ? 'bg-dark-surface-container/75 border border-accent/60 px-5 py-4'
                      : 'px-5 py-1'
                  }`}
                >
                  <p
                    className={`${TEXT_COLOR_CLASS[settings.textColor]} ${
                      isCurrent ? 'opacity-100' : isPast ? 'opacity-35' : distance === 1 ? 'opacity-70' : 'opacity-40'
                    }`}
                    style={{
                      fontSize: isCurrent
                        ? `clamp(22px, ${settings.fontSize}px, 44px)`
                        : `clamp(18px, ${Math.max(18, settings.fontSize - 6)}px, 34px)`,
                    }}
                  >
                    {text}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Expandable Playback Controls & Dock */}
      <footer className="w-full max-w-md lg:max-w-4xl mx-auto px-5 lg:px-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 z-20">
        {showControls && (
          <div className="mb-3 bg-dark-surface-container border border-dark-outline-variant rounded-[8px] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-label text-[12px] font-semibold text-dark-on-surface-variant">
                  Speed
                </span>
                <span className="font-mono text-[13px] text-dark-primary tabular-nums">
                  {settings.wpm} WPM
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ mirrorText: !settings.mirrorText })}
                  className={`px-2.5 py-1 rounded-[4px] font-label text-[12px] font-semibold border transition-colors ${
                    settings.mirrorText
                      ? 'bg-dark-primary-container border-dark-primary text-dark-on-primary-container'
                      : 'border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  Mirror
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ fontSize: Math.max(20, settings.fontSize - 2) })}
                  className="px-2 py-1 rounded-[4px] border border-dark-outline-variant font-label text-[12px] text-dark-on-surface-variant hover:text-dark-on-surface"
                  aria-label="Decrease text size"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ fontSize: Math.min(48, settings.fontSize + 2) })}
                  className="px-2 py-1 rounded-[4px] border border-dark-outline-variant font-label text-[12px] text-dark-on-surface-variant hover:text-dark-on-surface"
                  aria-label="Increase text size"
                >
                  A+
                </button>
              </div>
            </div>
            <input
              type="range"
              min={60}
              max={300}
              step={5}
              value={settings.wpm}
              onChange={(e) => onUpdateSettings({ wpm: Number(e.target.value) })}
              className="reed-slider w-full bg-dark-surface-container-highest text-dark-primary"
            />
          </div>
        )}

        <div className="bg-dark-surface-container border border-dark-outline-variant rounded-[12px] px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart script"
            className="w-11 h-11 inline-flex items-center justify-center rounded-[4px] text-dark-on-surface hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">replay</span>
          </button>

          <button
            type="button"
            onClick={handlePlayPause}
            disabled={!hasScriptContent}
            aria-label={studioState === 'playing' ? 'Pause' : 'Play'}
            className="min-h-[44px] inline-flex items-center gap-2 px-7 py-2 rounded-[4px] bg-dark-primary text-dark-on-primary font-label text-[14px] font-semibold transition-colors hover:bg-dark-on-primary-container disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              {studioState === 'playing' ? 'pause' : 'play_arrow'}
            </span>
            <span>{studioState === 'playing' ? 'Pause' : 'Play'}</span>
          </button>

          <span className="font-mono text-[12px] text-dark-on-surface-variant uppercase min-w-[74px] text-right">
            {statusLabel}
          </span>
        </div>
      </footer>
    </div>
  );
}
