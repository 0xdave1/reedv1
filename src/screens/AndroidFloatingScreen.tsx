import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ScreenId, Script, StudioSettings } from '../types/reed';

interface AndroidFloatingScreenProps {
  script: Script | null;
  settings: StudioSettings;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onNavigate: (screen: ScreenId) => void;
  onCreateScript: () => void;
}

export function AndroidFloatingScreen({
  script,
  settings,
  onUpdateSettings,
  onNavigate,
  onCreateScript,
}: AndroidFloatingScreenProps) {
  const [minimized, setMinimized] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [lineIdx, setLineIdx] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const dragStartRef = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);

  const lines = useMemo(() => {
    const raw = script?.body?.trim() ?? '';
    if (!raw) return [];
    return raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }, [script]);

  const hasScript = lines.length > 0;

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || minimized || !hasScript) return;
    const msPerLine = Math.max(2200, Math.round((24 / settings.wpm) * 60_000));
    const t = window.setInterval(() => {
      setLineIdx((prev) => (prev + 1) % lines.length);
    }, msPerLine);
    return () => window.clearInterval(t);
  }, [isPlaying, minimized, hasScript, settings.wpm, lines.length]);

  async function toggleCameraPreview() {
    if (cameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setCameraActive(false);
      setCameraError(null);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera preview is unavailable in this browser.');
      return;
    }

    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraActive(true);
    } catch {
      setCameraActive(false);
      setCameraError('Camera permission denied or no camera detected.');
    }
  }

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
  const nextLine = lines.length > 1 ? lines[(lineIdx + 1) % lines.length] : '';

  return (
    <div className="min-h-screen w-full bg-dark-surface-container-lowest flex items-center justify-center">
      <div className="min-h-screen w-full max-w-md relative overflow-hidden bg-dark-surface flex flex-col justify-between shadow-2xl">
        {/* Optional Real Camera Preview Background */}
        <video
          ref={videoRef}
          muted
          playsInline
          className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] ${
            cameraActive ? 'block' : 'hidden'
          }`}
        />
        {cameraActive && (
          <div className="absolute inset-0 bg-dark-surface/25 pointer-events-none" />
        )}

        {/* Top Bar */}
        <header className="relative z-10 px-4 pt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate('setup')}
            className="px-2.5 py-1.5 rounded-[4px] bg-dark-surface/85 border border-dark-outline-variant flex items-center gap-1.5 text-dark-on-surface hover:bg-dark-surface"
          >
            <span className="material-symbols-outlined text-[15px] text-dark-primary" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-label text-[12px] font-semibold">Setup</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleCameraPreview()}
            className="px-3 py-1.5 rounded-[4px] bg-dark-surface/85 border border-dark-outline-variant flex items-center gap-1.5 text-dark-on-surface font-label text-[12px] font-semibold hover:bg-dark-surface"
          >
            <span className="material-symbols-outlined text-[16px] text-dark-primary" aria-hidden="true">
              {cameraActive ? 'videocam_off' : 'videocam'}
            </span>
            <span>{cameraActive ? 'Hide camera' : 'Enable camera'}</span>
          </button>
        </header>

        {/* Draggable Floating Window (Web Preview of Android Overlay) */}
        {!minimized ? (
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
                  onClick={() => setMinimized(true)}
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

            {/* Script Content or Empty State */}
            <div className="px-4 py-3.5 flex flex-col gap-2.5">
              {hasScript ? (
                <>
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
                </>
              ) : (
                <div className="py-4 flex flex-col items-center text-center gap-2.5">
                  <p className="font-body text-[14px] text-dark-on-surface-variant">
                    No script loaded yet. Create or select a script to preview overlay scrolling.
                  </p>
                  <button
                    type="button"
                    onClick={onCreateScript}
                    className="min-h-[38px] px-4 py-1.5 rounded-[4px] bg-dark-primary text-dark-on-primary font-label text-[12px] font-semibold"
                  >
                    Create script
                  </button>
                </div>
              )}
            </div>

            {/* Compact Playback & Opacity Controls */}
            <div className="flex items-center justify-between gap-3 px-3 py-2.5 border-t border-dark-outline-variant/80">
              <button
                type="button"
                disabled={!hasScript}
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] bg-dark-primary text-dark-on-primary font-label text-[12px] font-semibold shrink-0 disabled:opacity-40"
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
        ) : (
          <section className="relative z-20 mx-4 mt-5 mb-auto flex justify-end">
            <div className="inline-flex items-center gap-2.5 px-3 py-2 rounded-[10px] bg-dark-surface/90 border border-dark-outline-variant shadow-xl backdrop-blur-sm">
              <span className="font-mono text-[12px] text-dark-on-surface tabular-nums">
                REED · {settings.wpm} WPM
              </span>
              <button
                type="button"
                aria-label="Expand overlay"
                onClick={() => setMinimized(false)}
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

        {/* Honest Platform Note */}
        <footer className="relative z-10 px-5 pb-7 pt-3 flex flex-col gap-2">
          {cameraError && (
            <p className="font-body text-[12px] text-center text-dark-tertiary bg-dark-surface/85 border border-dark-outline-variant rounded-[6px] px-3 py-2">
              {cameraError}
            </p>
          )}
          <p className="font-body text-[12px] text-center text-dark-on-surface-variant bg-dark-surface/80 border border-dark-outline-variant rounded-[6px] px-3 py-2">
            System-wide floating overlay over other camera apps requires the native Android build (SYSTEM_ALERT_WINDOW).
          </p>
        </footer>
      </div>
    </div>
  );
}
