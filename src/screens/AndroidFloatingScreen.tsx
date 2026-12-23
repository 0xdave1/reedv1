import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ANDROID_CAMERA_SCENE } from '../data/seedScripts';
import type { ScreenId, Script, StudioSettings } from '../types/reed';

interface AndroidFloatingScreenProps {
  script: Script | null;
  settings: StudioSettings;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onNavigate: (screen: ScreenId) => void;
}

type OverlayMode = 'expanded' | 'minimized' | 'permission';

export function AndroidFloatingScreen({
  script,
  settings,
  onUpdateSettings,
  onNavigate,
}: AndroidFloatingScreenProps) {
  const [mode, setMode] = useState<OverlayMode>('expanded');
  const [isPlaying, setIsPlaying] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);
  const [lineIdx, setLineIdx] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);

  const lines = useMemo(() => {
    const raw =
      script?.body?.trim() ||
      'First, we rebuilt our scrolling engine from the ground up so every word glides steadily.\n\nSecond, we placed your script right beside the camera lens to eliminate eye drift.\n\nFinally, adjust opacity and drag the overlay anywhere over your camera app.';
    return raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }, [script]);

  useEffect(() => {
    if (!isPlaying || mode !== 'expanded') return;
    const msPerLine = Math.max(2200, Math.round((24 / settings.wpm) * 60_000));
    const t = window.setInterval(() => {
      setLineIdx((prev) => (prev + 1) % lines.length);
    }, msPerLine);
    return () => window.clearInterval(t);
  }, [isPlaying, mode, settings.wpm, lines.length]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { px: e.clientX, py: e.clientY, ox: offset.x, oy: offset.y };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.px;
    const dy = e.clientY - dragStartRef.current.py;
    setOffset({
      x: Math.max(-140, Math.min(140, dragStartRef.current.ox + dx)),
      y: Math.max(-180, Math.min(180, dragStartRef.current.oy + dy)),
    });
  }

  function handlePointerUp() {
    dragStartRef.current = null;
  }

  const currentLine = lines[lineIdx] ?? '';
  const nextLine = lines[(lineIdx + 1) % lines.length] ?? '';

  return (
    <div className="min-h-screen w-full bg-[#0C0F0D] flex items-center justify-center">
      <div className="min-h-screen w-full max-w-md relative overflow-hidden bg-dark-surface flex flex-col justify-between shadow-2xl">
        {/* Host Camera App Viewfinder Background */}
        {!imgFailed ? (
          <img
            src={ANDROID_CAMERA_SCENE}
            alt="Smartphone camera viewfinder behind the REED floating overlay"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-[#2A332D] via-[#1C211E] to-[#121412]" />
        )}
        <div className="absolute inset-0 bg-dark-surface/25 pointer-events-none" />

        {/* Top Platform Indicator + State Switcher */}
        <header className="relative z-10 px-4 pt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate('setup')}
            className="px-2.5 py-1.5 rounded-[4px] bg-dark-surface/85 border border-dark-outline-variant flex items-center gap-1.5 text-dark-on-surface hover:bg-dark-surface"
          >
            <span className="material-symbols-outlined text-[15px] text-dark-primary" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-label text-[12px] font-semibold">Android</span>
          </button>

          <div className="flex items-center gap-0.5 bg-dark-surface/85 border border-dark-outline-variant rounded-[4px] p-0.5">
            {(['expanded', 'minimized', 'permission'] as OverlayMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded-[3px] font-label text-[12px] font-semibold transition-colors whitespace-nowrap ${
                  mode === m
                    ? 'bg-dark-primary text-dark-on-primary'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        </header>

        {/* Floating Teleprompter Overlay (Expanded & Draggable) */}
        {mode === 'expanded' && (
          <section
            style={{
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
              backgroundColor: `rgba(18, 20, 18, ${settings.bgTransparency / 100})`,
            }}
            className="relative z-20 mx-4 my-auto rounded-[12px] border border-dark-outline-variant shadow-2xl flex flex-col backdrop-blur-sm"
          >
            {/* Drag Handle + Window Controls */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className="flex items-center justify-between px-3 py-2.5 border-b border-dark-outline-variant/80 cursor-grab active:cursor-grabbing touch-none select-none"
            >
              <div className="flex items-center gap-1.5 text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  drag_indicator
                </span>
                <span className="font-mono text-[12px] text-dark-primary tabular-nums">
                  {settings.wpm} WPM
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Minimize overlay"
                  onClick={() => setMode('minimized')}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-[4px] text-dark-on-surface hover:bg-dark-surface-container-high"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">minimize</span>
                </button>
                <button
                  type="button"
                  aria-label="Close overlay"
                  onClick={() => onNavigate('setup')}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-[4px] text-dark-on-surface hover:bg-dark-surface-container-high"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                </button>
              </div>
            </div>

            {/* Transparent Script Window */}
            <div className="px-4 py-3.5 flex flex-col gap-2.5">
              <div className="rounded-[6px] bg-dark-surface/60 border border-accent/60 px-3 py-2.5">
                <p className="font-headline text-[18px] leading-[25px] font-semibold text-dark-on-surface">
                  {currentLine}
                </p>
              </div>
              {nextLine && (
                <p className="font-body text-[14px] leading-[20px] text-dark-on-surface-variant px-1">
                  {nextLine}
                </p>
              )}
            </div>

            {/* Compact Overlay Playback Bar + Opacity Slider */}
            <div className="flex items-center justify-between gap-3 px-3 py-2.5 border-t border-dark-outline-variant/80">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] bg-dark-primary text-dark-on-primary font-label text-[12px] font-semibold shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {isPlaying ? 'pause' : 'play_arrow'}
                </span>
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>

              <label className="flex items-center gap-2 flex-1 min-w-0">
                <span className="font-mono text-[11px] text-dark-on-surface-variant tabular-nums shrink-0">
                  {settings.bgTransparency}%
                </span>
                <input
                  type="range"
                  min={35}
                  max={95}
                  step={5}
                  value={settings.bgTransparency}
                  onChange={(e) => onUpdateSettings({ bgTransparency: Number(e.target.value) })}
                  className="reed-slider w-full bg-dark-surface-container-highest text-dark-primary"
                  aria-label="Overlay opacity"
                />
              </label>

              <button
                type="button"
                onClick={() => onNavigate('reading-studio')}
                aria-label="Expand to full Reading Studio"
                className="w-8 h-8 inline-flex items-center justify-center rounded-[4px] text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container-high shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">open_in_full</span>
              </button>
            </div>
          </section>
        )}

        {/* Minimized Floating Bar */}
        {mode === 'minimized' && (
          <section className="relative z-20 mx-4 mt-5 mb-auto flex justify-end">
            <div className="inline-flex items-center gap-2.5 px-3 py-2 rounded-[10px] bg-dark-surface/90 border border-dark-outline-variant shadow-xl backdrop-blur-sm">
              <span className="font-mono text-[12px] text-dark-on-surface tabular-nums">
                REED · {settings.wpm} WPM
              </span>
              <button
                type="button"
                aria-label="Expand overlay"
                onClick={() => setMode('expanded')}
                className="w-8 h-8 inline-flex items-center justify-center rounded-[4px] bg-dark-surface-container-high text-dark-on-surface"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_full</span>
              </button>
              <button
                type="button"
                aria-label="Close overlay"
                onClick={() => onNavigate('setup')}
                className="w-8 h-8 inline-flex items-center justify-center rounded-[4px] text-dark-on-surface-variant hover:text-dark-on-surface"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
              </button>
            </div>
          </section>
        )}

        {/* Permission Required State */}
        {mode === 'permission' && (
          <section className="relative z-20 mx-4 my-auto rounded-[12px] bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant p-5 shadow-xl flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[24px] text-light-primary mt-0.5" aria-hidden="true">
                layers
              </span>
              <div className="flex flex-col gap-1">
                <h1 className="font-title text-[17px] font-semibold text-light-on-surface">
                  Overlay permission required
                </h1>
                <p className="font-body text-[14px] text-light-on-surface-variant">
                  Android needs &ldquo;Display over other apps&rdquo; enabled so REED can float your script above your camera app.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMode('expanded')}
                className="min-h-[40px] px-4 py-2 rounded-[4px] border border-light-outline-variant text-light-on-surface font-label text-[13px] font-semibold"
              >
                Preview
              </button>
              <button
                type="button"
                onClick={() => setMode('expanded')}
                className="min-h-[40px] px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary font-label text-[13px] font-semibold"
              >
                Open Android Settings
              </button>
            </div>
          </section>
        )}

        {/* Host Camera Shutter Chrome (Visual Context Only) */}
        <footer className="relative z-10 px-5 pb-8 pt-4 flex flex-col items-center gap-4">
          <div className="flex items-center gap-5 px-4 py-1.5 rounded-full bg-dark-surface/75 backdrop-blur-sm">
            <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant">PHOTO</span>
            <span className="font-label text-[11px] font-semibold text-dark-primary">VIDEO</span>
            <span className="font-label text-[11px] font-semibold text-dark-on-surface-variant">PORTRAIT</span>
          </div>
          <div className="w-full flex items-center justify-around">
            <div className="w-11 h-11 rounded-[6px] bg-dark-surface/75 border border-dark-outline-variant" />
            <button
              type="button"
              aria-label="Open iOS Camera Studio to record"
              onClick={() => onNavigate('ios-camera')}
              className="w-16 h-16 rounded-full border-4 border-dark-on-surface flex items-center justify-center active:scale-95 transition-transform"
            >
              <span className="w-12 h-12 rounded-full bg-recording" />
            </button>
            <button
              type="button"
              aria-label="Switch camera mode"
              onClick={() => onNavigate('ios-camera')}
              className="w-11 h-11 rounded-full bg-dark-surface/75 border border-dark-outline-variant flex items-center justify-center text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">cameraswitch</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
