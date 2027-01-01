import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { RecordingTake, ScreenId, Script, StudioSettings } from '../types/reed';
import { formatClock } from '../types/reed';

interface IOSCameraStudioScreenProps {
  script: Script | null;
  settings: StudioSettings;
  onSaveTake: (take: Omit<RecordingTake, 'id' | 'takeNumber' | 'createdAt'>) => void;
  onNavigate: (screen: ScreenId) => void;
  onCreateScript: () => void;
}

type CamState = 'idle' | 'ready' | 'recording' | 'error';

export function IOSCameraStudioScreen({
  script,
  settings,
  onSaveTake,
  onNavigate,
  onCreateScript,
}: IOSCameraStudioScreenProps) {
  const [camState, setCamState] = useState<CamState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isScriptPlaying, setIsScriptPlaying] = useState(false);
  const [lineIdx, setLineIdx] = useState(0);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const lines = useMemo(() => {
    const raw = script?.body?.trim() ?? '';
    if (!raw) return [];
    return raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }, [script]);

  const hasScript = lines.length > 0;

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (camState !== 'recording') return;
    const t = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [camState]);

  useEffect(() => {
    if (!isScriptPlaying || !hasScript) return;
    const msPerLine = Math.max(2400, Math.round((22 / settings.wpm) * 60_000));
    const t = window.setInterval(() => {
      setLineIdx((prev) => (prev + 1) % lines.length);
    }, msPerLine);
    return () => window.clearInterval(t);
  }, [isScriptPlaying, hasScript, settings.wpm, lines.length]);

  async function enableCamera(nextFacing: 'user' | 'environment' = facingMode): Promise<MediaStream | null> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage('Camera and microphone recording are not available in this browser.');
      setCamState('error');
      return null;
    }

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      setErrorMessage(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCamState('ready');
      return stream;
    } catch {
      setErrorMessage('Camera & microphone permission denied or no recording device detected.');
      setCamState('error');
      return null;
    }
  }

  async function handleStartRecording() {
    let stream = streamRef.current;
    if (!stream) {
      stream = await enableCamera(facingMode);
    }
    if (!stream) return;

    if (typeof MediaRecorder === 'undefined') {
      setErrorMessage('MediaRecorder is not supported in this browser.');
      setCamState('error');
      return;
    }

    try {
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.start();
      recorderRef.current = recorder;
      setElapsedSec(0);
      setCamState('recording');
      if (hasScript) setIsScriptPlaying(true);
    } catch {
      setErrorMessage('Could not start video recording on this device.');
      setCamState('error');
    }
  }

  function handleStopRecording() {
    const rec = recorderRef.current;
    if (!rec || rec.state === 'inactive') return;

    const finalDuration = Math.max(1, elapsedSec);
    setIsScriptPlaying(false);

    rec.onstop = () => {
      const mimeType = rec.mimeType || 'video/webm';
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const url = blob.size > 0 ? URL.createObjectURL(blob) : null;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      recorderRef.current = null;

      if (!url) {
        setErrorMessage('No video data was captured.');
        setCamState('error');
        return;
      }

      onSaveTake({
        scriptId: script?.id ?? 'unassigned',
        scriptTitle: script?.title ?? 'Untitled recording',
        durationSec: finalDuration,
        videoUrl: url,
        mimeType,
        resolution: `${videoRef.current?.videoWidth || 1280}×${videoRef.current?.videoHeight || 720}`,
        fps: 30,
      });
      onNavigate('recording-review');
    };

    rec.stop();
  }

  function handleSwitchCamera() {
    if (camState === 'recording') return;
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    if (streamRef.current) {
      void enableCamera(next);
    }
  }

  const currentLine = lines[lineIdx] ?? '';
  const nextLine = lines.length > 1 ? lines[(lineIdx + 1) % lines.length] : '';
  const hasStream = camState === 'ready' || camState === 'recording';

  return (
    <div className="min-h-screen w-full bg-dark-surface-container-lowest flex items-center justify-center">
      <div className="min-h-screen w-full max-w-md relative overflow-hidden bg-dark-surface flex flex-col justify-between shadow-2xl">
        {/* Live Camera Feed */}
        <video
          ref={videoRef}
          muted
          playsInline
          className={`absolute inset-0 w-full h-full object-cover ${
            hasStream ? 'block' : 'hidden'
          } ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
        />
        {hasStream && (
          <div className="absolute inset-0 bg-gradient-to-b from-dark-surface/80 via-transparent to-dark-surface/80 pointer-events-none" />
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
                {formatClock(elapsedSec)}
              </span>
            </div>

            <button
              type="button"
              aria-label="Switch front or rear camera"
              disabled={camState === 'recording'}
              onClick={handleSwitchCamera}
              className="w-10 h-10 inline-flex items-center justify-center rounded-[4px] bg-dark-surface/80 border border-dark-outline-variant text-dark-on-surface disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">cameraswitch</span>
            </button>
          </div>

          {/* Script Overlay Positioned Near Camera Lens */}
          {hasScript ? (
            <div className="rounded-[12px] bg-dark-surface/80 border border-dark-outline-variant px-4 py-3 flex flex-col gap-1.5 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[12px] text-dark-primary tabular-nums">
                  {settings.wpm} WPM
                </span>
                <span className="font-label text-[12px] text-dark-on-surface-variant truncate max-w-[180px]">
                  {script?.title}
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
          ) : (
            <div className="rounded-[12px] bg-dark-surface/85 border border-dark-outline-variant px-4 py-3 flex items-center justify-between gap-3">
              <span className="font-body text-[13px] text-dark-on-surface-variant">
                No script loaded yet.
              </span>
              <button
                type="button"
                onClick={onCreateScript}
                className="px-3 py-1.5 rounded-[4px] bg-dark-primary text-dark-on-primary font-label text-[12px] font-semibold shrink-0"
              >
                Create script
              </button>
            </div>
          )}
        </header>

        {/* Center Camera Prompt / Honest Error Card */}
        {camState === 'idle' && (
          <section className="relative z-20 mx-4 my-auto rounded-[12px] bg-dark-surface-container border border-dark-outline-variant p-5 flex flex-col items-center text-center gap-3">
            <span className="material-symbols-outlined text-[28px] text-dark-primary" aria-hidden="true">
              videocam
            </span>
            <h1 className="font-title text-[17px] font-semibold text-dark-on-surface">
              Start camera preview
            </h1>
            <p className="font-body text-[13px] text-dark-on-surface-variant">
              Grant camera and microphone access to record real video beneath your script.
            </p>
            <button
              type="button"
              onClick={() => void enableCamera()}
              className="min-h-[42px] px-5 py-2 rounded-[4px] bg-dark-primary text-dark-on-primary font-label text-[13px] font-semibold"
            >
              Enable camera
            </button>
          </section>
        )}

        {camState === 'error' && (
          <section className="relative z-20 mx-4 my-auto rounded-[12px] bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant p-5 shadow-xl flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[24px] text-light-error mt-0.5" aria-hidden="true">
                videocam_off
              </span>
              <div className="flex flex-col gap-1">
                <h1 className="font-title text-[17px] font-semibold text-light-on-surface">
                  Camera unavailable
                </h1>
                <p className="font-body text-[14px] text-light-on-surface-variant">
                  {errorMessage ?? 'Unable to access your camera and microphone.'}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => onNavigate('setup')}
                className="min-h-[40px] px-4 py-2 rounded-[4px] border border-light-outline-variant text-light-on-surface font-label text-[13px] font-semibold"
              >
                Back to Setup
              </button>
              <button
                type="button"
                onClick={() => void enableCamera()}
                className="min-h-[40px] px-4 py-2 rounded-[4px] bg-light-primary text-light-on-primary font-label text-[13px] font-semibold"
              >
                Retry
              </button>
            </div>
          </section>
        )}

        {/* Bottom Real Recording Controls */}
        <footer className="relative z-10 px-6 pb-8 pt-4 flex items-center justify-between">
          <button
            type="button"
            disabled={!hasScript}
            aria-label={isScriptPlaying ? 'Pause script scrolling' : 'Play script scrolling'}
            onClick={() => setIsScriptPlaying((p) => !p)}
            className="w-11 h-11 rounded-[4px] bg-dark-surface/80 border border-dark-outline-variant flex items-center justify-center text-dark-on-surface disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              {isScriptPlaying ? 'pause' : 'play_arrow'}
            </span>
          </button>

          {camState === 'recording' ? (
            <button
              type="button"
              onClick={handleStopRecording}
              aria-label="Stop recording and review"
              className="w-16 h-16 rounded-full border-4 border-dark-on-surface flex items-center justify-center active:scale-95 transition-transform"
            >
              <span className="w-6 h-6 rounded-[4px] bg-recording" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleStartRecording()}
              aria-label="Start recording"
              className="w-16 h-16 rounded-full border-4 border-dark-on-surface flex items-center justify-center active:scale-95 transition-transform"
            >
              <span className="w-12 h-12 rounded-full bg-recording" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('recording-review')}
            className="min-h-[42px] px-4 py-2 rounded-[4px] bg-dark-surface/80 border border-dark-outline-variant font-label text-[13px] font-semibold text-dark-on-surface"
          >
            Last take
          </button>
        </footer>
      </div>
    </div>
  );
}
