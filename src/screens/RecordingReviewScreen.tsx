import React, { useEffect, useRef, useState } from 'react';
import { CREATOR_STUDIO_PORTRAIT } from '../data/seedScripts';
import type { RecordingTake, ScreenId, Script } from '../types/reed';
import { formatClock, formatDuration } from '../types/reed';

interface RecordingReviewScreenProps {
  take: RecordingTake | null;
  script: Script | null;
  onNavigate: (screen: ScreenId) => void;
}

export function RecordingReviewScreen({
  take,
  script,
  onNavigate,
}: RecordingReviewScreenProps) {
  const durationSec = take?.durationSec ?? 84;
  const title = take?.scriptTitle ?? script?.title ?? 'Q4 Product Keynote';
  const takeNumber = take?.takeNumber ?? 1;

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(take?.videoUrl ? 0 : Math.min(28, Math.floor(durationSec / 3)));
  const [savedBanner, setSavedBanner] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const currentSecRef = useRef(currentSec);
  currentSecRef.current = currentSec;

  useEffect(() => {
    if (take?.videoUrl || !isPlaying) return;
    const t = window.setInterval(() => {
      const next = currentSecRef.current + 1;
      if (next >= durationSec) {
        currentSecRef.current = 0;
        setCurrentSec(0);
        setIsPlaying(false);
      } else {
        currentSecRef.current = next;
        setCurrentSec(next);
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPlaying, durationSec, take?.videoUrl]);

  function handleTogglePlay() {
    if (take?.videoUrl && videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        void videoRef.current.play();
        setIsPlaying(true);
      }
      return;
    }
    setIsPlaying((p) => !p);
  }

  function handleSaveToPhotos() {
    if (take?.videoUrl) {
      const a = document.createElement('a');
      a.href = take.videoUrl;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-take-${takeNumber}.webm`;
      a.click();
    }
    setSavedBanner(true);
  }

  const pct = durationSec > 0 ? Math.min(100, Math.round((currentSec / durationSec) * 100)) : 0;

  return (
    <div className="min-h-screen w-full bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface flex flex-col justify-between">
      <div className="min-h-screen w-full max-w-md mx-auto flex flex-col justify-between">
        {/* Contextual Header */}
        <header className="flex items-center justify-between px-5 pt-5 pb-3">
          <button
            type="button"
            onClick={() => onNavigate('ios-camera')}
            className="inline-flex items-center gap-1 min-h-[40px] text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
            <span className="font-label text-[14px] font-semibold">Studio</span>
          </button>
          <h1 className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Review take
          </h1>
          <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums min-w-[44px] text-right">
            {formatClock(durationSec)}
          </span>
        </header>

        {/* Video Preview Player */}
        <main className="flex-1 px-5 flex flex-col gap-4">
          <div className="relative w-full aspect-[9/14] max-h-[62vh] rounded-[12px] overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface">
            {take?.videoUrl ? (
              <video
                ref={videoRef}
                src={take.videoUrl}
                playsInline
                onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
                onEnded={() => setIsPlaying(false)}
                className="w-full h-full object-cover"
              />
            ) : !imgFailed ? (
              <img
                src={CREATOR_STUDIO_PORTRAIT}
                alt="Recorded video preview frame"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-b from-[#252A27] to-[#121412]" />
            )}

            {/* Center Play/Pause Overlay */}
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause recording' : 'Play recording'}
              className="absolute inset-0 flex items-center justify-center bg-dark-surface/20"
            >
              <span className="w-14 h-14 rounded-full bg-light-surface-container-lowest/95 text-light-on-surface flex items-center justify-center shadow-lg transition-transform hover:scale-105">
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                  {isPlaying ? 'pause' : 'play_arrow'}
                </span>
              </span>
            </button>

            {/* Scrubber Bar */}
            <div className="absolute bottom-0 inset-x-0 bg-dark-surface/80 backdrop-blur-sm px-4 py-3 flex items-center gap-3">
              <span className="font-mono text-[12px] text-dark-on-surface tabular-nums">
                {formatClock(currentSec)}
              </span>
              <div
                className="flex-1 h-1.5 rounded-full bg-dark-surface-container-high overflow-hidden cursor-pointer"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  const nextSec = ratio * durationSec;
                  setCurrentSec(nextSec);
                  if (videoRef.current) videoRef.current.currentTime = nextSec;
                }}
              >
                <div className="h-full bg-dark-primary rounded-full" style={{ width: `${pct}%` }} />
              </div>
              <span className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                {formatClock(durationSec)}
              </span>
            </div>
          </div>

          {/* Take Summary */}
          <div className="flex items-center justify-between px-0.5">
            <div>
              <p className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                {title} · Take {takeNumber}
              </p>
              <p className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {take?.resolution ?? '1080p'} · {take?.fps ?? 30}fps · {formatDuration(durationSec)}
              </p>
            </div>
          </div>

          {/* Saved Success Confirmation Banner */}
          {savedBanner && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-[8px] bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container px-4 py-3 flex items-center justify-between animate-reed-enter"
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">check_circle</span>
                <span className="font-label text-[13px] font-semibold">Saved to Photos</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="font-label text-[13px] font-semibold underline"
              >
                Done
              </button>
            </div>
          )}
        </main>

        {/* Actions: Retake & Save to Photos */}
        <footer className="px-5 pb-8 pt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('ios-camera')}
            className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-[14px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">replay</span>
            <span>Retake</span>
          </button>
          <button
            type="button"
            onClick={handleSaveToPhotos}
            className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">save_alt</span>
            <span>Save to Photos</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
