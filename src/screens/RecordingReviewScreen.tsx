import React, { useRef, useState } from 'react';
import type { RecordingTake, ScreenId, Script } from '../types/reed';
import { formatClock, formatDuration } from '../types/reed';

interface RecordingReviewScreenProps {
  take: RecordingTake | null;
  script: Script | null;
  onNavigate: (screen: ScreenId) => void;
  onDeleteTake: () => void;
}

export function RecordingReviewScreen({
  take,
  script,
  onNavigate,
  onDeleteTake,
}: RecordingReviewScreenProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [downloadedBanner, setDownloadedBanner] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  if (!take || !take.videoUrl) {
    return (
      <div className="min-h-screen w-full bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface flex flex-col justify-between">
        <div className="min-h-screen w-full max-w-md mx-auto flex flex-col justify-between px-5 py-6">
          <header className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('ios-camera')}
              className="inline-flex items-center gap-1 min-h-[40px] text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
              <span className="font-label text-[14px] font-semibold">Camera</span>
            </button>
            <h1 className="font-title text-[15px] font-semibold">Review take</h1>
            <span className="w-16" />
          </header>

          <main className="flex-1 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-14 h-14 rounded-[10px] bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-primary dark:text-dark-primary">
              <span className="material-symbols-outlined text-[28px]" aria-hidden="true">videocam</span>
            </div>
            <div className="flex flex-col gap-1 max-w-xs">
              <h2 className="font-headline text-[20px] font-semibold">No recording yet</h2>
              <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Record a real take in Camera Studio to preview, scrub, and download it here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ios-camera')}
              className="min-h-[46px] px-6 py-2.5 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[14px] font-semibold"
            >
              Record a take
            </button>
          </main>

          <div />
        </div>
      </div>
    );
  }

  const durationSec = take.durationSec;
  const title = take.scriptTitle || script?.title || 'Untitled recording';
  const pct = durationSec > 0 ? Math.min(100, Math.round((currentSec / durationSec) * 100)) : 0;

  function handleTogglePlay() {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      void videoRef.current.play();
      setIsPlaying(true);
    }
  }

  function handleDownloadVideo() {
    if (!take?.videoUrl) return;
    const ext = take.mimeType.includes('mp4') ? 'mp4' : 'webm';
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'reed-take';
    const a = document.createElement('a');
    a.href = take.videoUrl;
    a.download = `${slug}-take-${take.takeNumber}.${ext}`;
    a.click();
    setDownloadedBanner(true);
  }

  function handleDelete() {
    onDeleteTake();
    onNavigate('ios-camera');
  }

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
            <span className="font-label text-[14px] font-semibold">Camera</span>
          </button>
          <h1 className="font-title text-[15px] font-semibold">Review take</h1>
          <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums min-w-[44px] text-right">
            {formatClock(durationSec)}
          </span>
        </header>

        {/* Real Video Preview Player */}
        <main className="flex-1 px-5 flex flex-col gap-4">
          <div className="relative w-full aspect-[9/14] max-h-[62vh] rounded-[12px] overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface">
            <video
              ref={videoRef}
              src={take.videoUrl}
              playsInline
              onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
              onEnded={() => setIsPlaying(false)}
              className="w-full h-full object-cover"
            />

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
          <div className="flex items-center justify-between gap-3 px-0.5">
            <div className="min-w-0">
              <p className="font-title text-[15px] font-semibold truncate">
                {title} · Take {take.takeNumber}
              </p>
              <p className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {take.resolution} · {formatDuration(durationSec)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDelete}
              className="min-h-[38px] px-3 py-1.5 rounded-[4px] font-label text-[13px] font-semibold text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container/40 shrink-0"
            >
              Delete
            </button>
          </div>

          {downloadedBanner && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-[8px] bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container px-4 py-3 flex items-center justify-between animate-reed-enter"
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">check_circle</span>
                <span className="font-label text-[13px] font-semibold">Download started</span>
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

        {/* Actions: Retake & Download */}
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
            onClick={handleDownloadVideo}
            className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-[4px] bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-[14px] font-semibold hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
            <span>Save video</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
