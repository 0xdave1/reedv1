import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CREATOR_STUDIO_PORTRAIT } from '../data/seedScripts';
import type { RecordingTake, ScreenId, Script, StudioSettings } from '../types/reed';
import { formatClock } from '../types/reed';

interface IOSCameraStudioScreenProps {
  script: Script | null;
  settings: StudioSettings;
  onSaveTake: (take: Omit<RecordingTake, 'id' | 'takeNumber' | 'createdAt'>) => void;
  onNavigate: (screen: ScreenId) => void;
}

type CamState = 'recording' | 'idle' | 'denied';

export function IOSCameraStudioScreen({
  script,
  settings,
  onSaveTake,
  onNavigate,
}: IOSCameraStudioScreenProps) {
  const [camState, setCamState] = useState<CamState>('recording');
  const [elapsedSec, setElapsedSec] = useState(42);
  const [isScriptPlaying, setIsScriptPlaying] = useState(true);
  const [lineIdx, setLineIdx] = useState(0);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [liveStreamActive, setLiveStreamActive] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const lines = useMemo(() => {
    const raw =
      script?.body?.trim() ||
      'First, we rebuilt our scrolling engine from the ground up so every word glides steadily.\n\nSecond, we placed your script right beside the camera lens to eliminate eye drift.\n\nFinally, review your take immediately and save straight to your device.';
    return raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }, [script]);

  // Clean up media stream on unmount
  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Recording elapsed clock
  useEffect(() => {
    if (camState !== 'recording') return;
    const t = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [camState]);

  // Lens-adjacent script auto-advance
  useEffect(() => {
    if (!isScriptPlaying || camState === 'denied') return;
    const msPerLine = Math.max(2400, Math.round((22 / settings.wpm) * 60_000));
    const t = window.setInterval(() => {
      setLineIdx((prev) => (prev + 1) % lines.length);
    }, msPerLine);
    return () => window.clearInterval(t);
  }, [isScriptPlaying, camState, settings.wpm, lines.length]);

  async function tryEnableLiveCamera(nextFacing: 'user' | 'environment' = facingMode) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return;
    }
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setLiveStreamActive(true);
      chunksRef.current = [];
      if (typeof MediaRecorder !== 'undefined') {
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.start();
        recorderRef.current = recorder;
      }
      setElapsedSec(0);
      setCamState('recording');
    } catch {
      setLiveStreamActive(false);
    }
  }

  function handleStopAndReview() {
    const finishAndGo = (videoUrl: string | null, mimeType: string) => {
      onSaveTake({
        scriptId: script?.id ?? 'default',
        scriptTitle: script?.title ?? 'Q4 Product Keynote',
        durationSec: Math.max(1, elapsedSec),
        videoUrl,
        mimeType,
        resolution: '1080p',
        fps: 30,
      });
      onNavigate('recording-review');
    };

    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      const rec = recorderRef.current;
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'video/webm' });
        const url = blob.size > 0 ? URL.createObjectURL(blob) : null;
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        finishAndGo(url, rec.mimeType || 'video/webm');
      };
      rec.stop();
    } else {
      finishAndGo(null, 'video/mp4');
    }
  }

  function handleSwitchCamera() {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    if (liveStreamActive) {
      void tryEnableLiveCamera(next);
    }
  }

  const currentLine = lines[lineIdx] ?? '';
  const nextLine = lines[(lineIdx + 1) % lines.length] ?? '';

  return (
    <div className="min-h-screen w-full bg-[#0C0F0D] flex items-center justify-center">
      <div className="min-h-screen w-full max-w-md relative overflow-hidden bg-dark-surface flex flex-col justify-between shadow-2xl">
        {/* Live Camera Video or Portrait Studio Preview */}
        {camState !== 'denied' && (
          <>
            <video
              ref={videoRef}
              muted
              playsInline
              className={`absolute inset-0 w-full h-full object-cover ${
                liveStreamActive ? 'block' : 'hidden'
              } ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
            />
            {!liveStreamActive &&
              (!imgFailed ? (
                <img
                  src={CREATOR_STUDIO_PORTRAIT}
                  alt="Live iOS camera preview in REED Studio"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-b from-[#252A27] via-[#181B19] to-[#0E100E]" />
              ))}
            <div className="absolute inset-0 bg-gradient-to-b from-dark-surface/85 via-transparent to-dark-surface/80 pointer-events-none" />
          </>
        )}

        {/* Top Camera Bar + Script Overlay Near Lens */}
        <header className="relative z-10 px-4 pt-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Close Camera Studio"
              onClick={() => onNavigate('setup')}
              className="w-10 h-10 inline-flex items-center justify-center rounded-[4px] bg-dark-surface/80 border border-dark-outline-variant text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
            </button>

            <div className="px-3 py-1.5 rounded-[4px] bg-dark-surface/85 border border-dark-outline-variant flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  camState === 'recording' ? 'bg-recording' : 'bg-dark-outline'
                }`}
              />
              <span className="font-mono text-[14px] text-dark-on-surface tabular-nums">
                {camState === 'recording' ? formatClock(elapsedSec) : '00:00'}
              </span>
            </div>

            <button
              type="button"
              aria-label="Switch front or rear camera"
              onClick={handleSwitchCamera}
              className="w-10 h-10 inline-flex items-center justify-center rounded-[4px] bg-dark-surface/80 border border-dark-outline-variant text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">cameraswitch</span>
            </button>
          </div>

          {/* State Switcher */}
          <div className="flex items-center justify-center gap-1">
            {([
              { id: 'recording', label: 'Recording' },
              { id: 'idle', label: 'Ready' },
              { id: 'denied', label: 'Permission denied' },
            ] as Array<{ id: CamState; label: string }>).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setCamState(s.id);
                  if (s.id === 'idle') setElapsedSec(0);
                }}
                className={`px-2.5 py-1 rounded-[4px] font-label text-[12px] font-semibold transition-colors whitespace-nowrap ${
                  camState === s.id
                    ? 'bg-dark-primary text-dark-on-primary'
                    : 'bg-dark-surface/80 text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Script Overlay Positioned Near Camera Lens */}
          {camState !== 'denied' && (
            <div className="rounded-[12px] bg-dark-surface/80 border border-dark-outline-variant px-4 py-3 flex flex-col gap-1.5 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[12px] text-dark-primary tabular-nums">
                  {settings.wpm} WPM
                </span>
                <span className="font-label text-[12px] text-dark-on-surface-variant">
                  iOS Camera Studio
                </span>
              </div>
              <div className="rounded-[6px] bg-dark-surface-container/60 border border-accent/60 px-3 py-2">
                <p className="font-headline text-[17px] leading-[24px] font-semibold text-dark-on-surface">
                  {currentLine}
                </p>
              </div>
              {nextLine && (
                <p className="font-body text-[12px] leading-[17px] text-dark-on-surface-variant px-1">
                  {nextLine}
                </p>
              )}
            </div>
          )}
        </header>

        {/* Permission Denied Card */}
        {camState === 'denied' && (
          <section className="relative z-20 mx-4 my-auto rounded-[12px] bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant p-5 shadow-xl flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[24px] text-light-error mt-0.5" aria-hidden="true">
                videocam_off
              </span>
              <div className="flex flex-col gap-1">
                <h1 className="font-title text-[17px] font-semibold text-light-on-surface">
                  Camera &amp; microphone access needed
                </h1>
                <p className="font-body text-[14px] text-light-on-surface-variant">
                  REED needs camera and microphone permissions to record video alongside your script.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCamState('idle')}
                className="min-h-[40px] px-4 py-2 rounded-[4px] border border-light-outline-variant text-light-on-surface font-label text-[13px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setCamState('recording');
                  void tryEnableLiveCamera();
                }}
                className="min-h-[40px] px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary font-label text-[13px] font-semibold"
              >
                Enable Camera
              </button>
            </div>
          </section>
        )}

        {/* Bottom Reading & Recording Controls */}
        <footer className="relative z-10 px-6 pb-8 pt-4 flex items-center justify-between">
          <button
            type="button"
            aria-label={isScriptPlaying ? 'Pause script scrolling' : 'Resume script scrolling'}
            onClick={() => setIsScriptPlaying((p) => !p)}
            className="w-11 h-11 rounded-[4px] bg-dark-surface/80 border border-dark-outline-variant flex items-center justify-center text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              {isScriptPlaying ? 'pause' : 'play_arrow'}
            </span>
          </button>

          {camState === 'recording' ? (
            <button
              type="button"
              onClick={handleStopAndReview}
              aria-label="Stop recording and review"
              className="w-16 h-16 rounded-full border-4 border-dark-on-surface flex items-center justify-center active:scale-95 transition-transform"
            >
              <span className="w-6 h-6 rounded-[4px] bg-recording" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setElapsedSec(0);
                setCamState('recording');
                void tryEnableLiveCamera();
              }}
              aria-label="Start recording"
              className="w-16 h-16 rounded-full border-4 border-dark-on-surface flex items-center justify-center active:scale-95 transition-transform"
            >
              <span className="w-12 h-12 rounded-full bg-recording" />
            </button>
          )}

          <button
            type="button"
            onClick={handleStopAndReview}
            className="min-h-[42px] px-4 py-2 rounded-[4px] bg-dark-surface/80 border border-dark-outline-variant font-label text-[13px] font-semibold text-dark-on-surface"
          >
            Review
          </button>
        </footer>
      </div>
    </div>
  );
}
