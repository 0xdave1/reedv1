import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { ToggleSwitch } from '../components/ToggleSwitch';
import {
  PcmPlaybackQueue,
  computeRmsLevel,
  downsampleTo16k,
  float32ToPcm16Base64,
} from '../utils/liveAudio';
import type { ScreenId, Script } from '../types/reed';

interface LiveTranslationScreenProps {
  script: Script | null;
  onNavigate: (screen: ScreenId) => void;
  onCreateScript: () => void;
  onSaveTranslationAsScript: (title: string, body: string) => void;
}

type ConnectionState = 'idle' | 'connecting' | 'live' | 'error';

const TARGET_LANGUAGES: Array<{ code: string; label: string }> = [
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'it', label: 'Italian' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'zh', label: 'Mandarin Chinese' },
  { code: 'ar', label: 'Arabic' },
  { code: 'hi', label: 'Hindi' },
  { code: 'yo', label: 'Yoruba' },
  { code: 'ha', label: 'Hausa' },
  { code: 'ig', label: 'Igbo' },
  { code: 'sw', label: 'Swahili' },
  { code: 'nl', label: 'Dutch' },
  { code: 'pl', label: 'Polish' },
  { code: 'ru', label: 'Russian' },
  { code: 'tr', label: 'Turkish' },
  { code: 'vi', label: 'Vietnamese' },
  { code: 'th', label: 'Thai' },
  { code: 'id', label: 'Indonesian' },
  { code: 'ms', label: 'Malay' },
  { code: 'tl', label: 'Tagalog' },
  { code: 'he', label: 'Hebrew' },
  { code: 'el', label: 'Greek' },
  { code: 'sv', label: 'Swedish' },
  { code: 'nb', label: 'Norwegian' },
  { code: 'da', label: 'Danish' },
  { code: 'fi', label: 'Finnish' },
  { code: 'cs', label: 'Czech' },
  { code: 'ro', label: 'Romanian' },
  { code: 'uk', label: 'Ukrainian' },
  { code: 'bn', label: 'Bengali' },
  { code: 'ur', label: 'Urdu' },
  { code: 'fa', label: 'Persian' },
  { code: 'en', label: 'English' },
];

const PRESET_VOICES: Array<{ value: string; label: string }> = [
  { value: 'mirror', label: 'Mirror speaker voice' },
  { value: 'Kore', label: 'Kore' },
  { value: 'Zephyr', label: 'Zephyr' },
  { value: 'Puck', label: 'Puck' },
  { value: 'Charon', label: 'Charon' },
  { value: 'Fenrir', label: 'Fenrir' },
  { value: 'Aoede', label: 'Aoede' },
  { value: 'Leda', label: 'Leda' },
  { value: 'Orus', label: 'Orus' },
];

export function LiveTranslationScreen({
  script,
  onNavigate,
  onCreateScript,
  onSaveTranslationAsScript,
}: LiveTranslationScreenProps) {
  const [targetLang, setTargetLang] = useState('es');
  const [voiceName, setVoiceName] = useState('mirror');
  const [echoTargetLanguage, setEchoTargetLanguage] = useState(false);
  const [glossary, setGlossary] = useState('');
  const [showScriptCue, setShowScriptCue] = useState(Boolean(script?.body?.trim()));
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);

  const [connState, setConnState] = useState<ConnectionState>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [inputTranscript, setInputTranscript] = useState('');
  const [outputTranscript, setOutputTranscript] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const playbackRef = useRef<PcmPlaybackQueue | null>(null);
  const isLiveRef = useRef(false);
  const outputEndRef = useRef<HTMLDivElement | null>(null);
  const inputEndRef = useRef<HTMLDivElement | null>(null);

  const stopSession = useCallback((preserveError = false) => {
    isLiveRef.current = false;

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'stop' }));
        }
        ws.close();
      } catch {
        // ignore
      }
    }

    playbackRef.current?.clear();
    setMicLevel(0);
    if (!preserveError) {
      setConnState('idle');
    }
  }, []);

  useEffect(() => {
    return () => {
      stopSession();
      playbackRef.current?.dispose();
      playbackRef.current = null;
    };
  }, [stopSession]);

  useEffect(() => {
    playbackRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    playbackRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    inputEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [inputTranscript]);

  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [outputTranscript]);

  const startSession = useCallback(async () => {
    stopSession();
    setErrorMsg(null);
    setConnState('connecting');

    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone capture is not available in this browser.');
      setConnState('error');
      return;
    }

    let micStream: MediaStream;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: 1,
        },
      });
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow microphone access and try again.'
          : 'Could not access your microphone.';
      setErrorMsg(message);
      setConnState('error');
      return;
    }

    streamRef.current = micStream;

    if (!playbackRef.current) {
      playbackRef.current = new PcmPlaybackQueue();
    }
    playbackRef.current.setMuted(muted);
    playbackRef.current.setVolume(volume);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-translate`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'start',
          targetLanguageCode: targetLang,
          voiceName,
          echoTargetLanguage,
          systemInstruction: glossary.trim() || undefined,
        })
      );
    };

    ws.onmessage = (event) => {
      let msg: {
        type?: string;
        status?: string;
        text?: string;
        data?: string;
        message?: string;
      };
      try {
        msg = JSON.parse(event.data as string);
      } catch {
        return;
      }

      if (msg.type === 'status') {
        if (msg.status === 'connected') {
          isLiveRef.current = true;
          setConnState('live');
        } else if (msg.status === 'connecting') {
          setConnState('connecting');
        } else if (msg.status === 'disconnected' && isLiveRef.current) {
          stopSession();
        }
      } else if (msg.type === 'inputTranscript' && msg.text) {
        setInputTranscript((prev) => `${prev}${msg.text}`);
      } else if (msg.type === 'outputTranscript' && msg.text) {
        setOutputTranscript((prev) => `${prev}${msg.text}`);
      } else if (msg.type === 'audio' && msg.data) {
        playbackRef.current?.enqueueBase64(msg.data);
      } else if (msg.type === 'interrupted') {
        playbackRef.current?.clear();
      } else if (msg.type === 'error' && msg.message) {
        setErrorMsg(msg.message);
        setConnState('error');
        stopSession(true);
      }
    };

    ws.onerror = () => {
      setErrorMsg('Unable to reach the live translation server. Try again in a moment.');
      setConnState('error');
      stopSession(true);
    };

    ws.onclose = () => {
      if (wsRef.current === ws) {
        wsRef.current = null;
        if (isLiveRef.current) {
          stopSession();
        } else {
          setConnState((prev) => (prev === 'connecting' ? 'idle' : prev));
        }
      }
    };

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const inputCtx = new AudioCtx();
      inputCtxRef.current = inputCtx;

      if (inputCtx.state === 'suspended') {
        await inputCtx.resume();
      }

      const source = inputCtx.createMediaStreamSource(micStream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      sourceRef.current = source;
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        const channelData = e.inputBuffer.getChannelData(0);
        const level = computeRmsLevel(channelData);
        setMicLevel(level);

        if (!isLiveRef.current || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
          return;
        }
        const pcm16k = downsampleTo16k(channelData, inputCtx.sampleRate);
        const base64 = float32ToPcm16Base64(pcm16k);
        wsRef.current.send(JSON.stringify({ type: 'audio', data: base64 }));
      };

      // Route through a silent gain node so the user does not hear raw mic feedback.
      const silentGain = inputCtx.createGain();
      silentGain.gain.value = 0;
      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(inputCtx.destination);
    } catch {
      setErrorMsg('Failed to initialize microphone audio processing.');
      setConnState('error');
      stopSession(true);
    }
  }, [echoTargetLanguage, glossary, muted, stopSession, targetLang, voiceName, volume]);

  const activeLangLabel =
    TARGET_LANGUAGES.find((l) => l.code === targetLang)?.label ?? targetLang.toUpperCase();
  const isActive = connState === 'live' || connState === 'connecting';

  const handleCopy = async () => {
    const text = outputTranscript.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setErrorMsg('Could not copy to clipboard.');
    }
  };

  const handleSaveAsScript = () => {
    const body = outputTranscript.trim();
    if (!body) return;
    const baseTitle = script?.title ? `${script.title} (${activeLangLabel})` : `Live translation (${activeLangLabel})`;
    onSaveTranslationAsScript(baseTitle, body);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <AppShell activeTab="setup" onNavigate={onNavigate} onQuickCreate={onCreateScript}>
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-1.5 pt-1">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-headline text-[24px] lg:text-[32px] leading-[30px] lg:leading-[38px] font-bold text-light-on-surface dark:text-dark-on-surface">
              Live translation
            </h1>
            <button
              type="button"
              onClick={() => onNavigate('setup')}
              className="font-label text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
            >
              Back to setup
            </button>
          </div>
          <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Speak into your microphone to hear real-time speech-to-speech translation and live captions.
          </p>
        </section>

        {/* Controls Card */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 lg:p-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Target language
              </span>
              <select
                value={targetLang}
                disabled={isActive}
                onChange={(e) => setTargetLang(e.target.value)}
                className="min-h-[42px] rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-body text-[14px] px-3 focus:border-light-primary focus:outline-none disabled:opacity-60"
              >
                {TARGET_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Output voice
              </span>
              <select
                value={voiceName}
                disabled={isActive}
                onChange={(e) => setVoiceName(e.target.value)}
                className="min-h-[42px] rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-body text-[14px] px-3 focus:border-light-primary focus:outline-none disabled:opacity-60"
              >
                {PRESET_VOICES.map((voice) => (
                  <option key={voice.value} value={voice.value}>
                    {voice.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-1">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Glossary / names (optional)
              </span>
              <input
                type="text"
                maxLength={600}
                disabled={isActive}
                value={glossary}
                onChange={(e) => setGlossary(e.target.value)}
                placeholder="e.g. Keep brand name REED unchanged"
                className="min-h-[42px] rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-body text-[14px] px-3 placeholder:text-light-on-surface-variant/60 dark:placeholder:text-dark-on-surface-variant/60 focus:border-light-primary focus:outline-none disabled:opacity-60"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant items-center">
            <div className="flex items-center justify-between gap-3">
              <span className="font-body text-[13px] text-light-on-surface dark:text-dark-on-surface">
                Echo {activeLangLabel} input
              </span>
              <ToggleSwitch
                checked={echoTargetLanguage}
                onChange={(val) => {
                  if (!isActive) setEchoTargetLanguage(val);
                }}
                ariaLabel="Echo target language input"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="font-body text-[13px] text-light-on-surface dark:text-dark-on-surface">
                Mute translated audio
              </span>
              <ToggleSwitch
                checked={muted}
                onChange={setMuted}
                ariaLabel="Mute translated audio"
              />
            </div>

            <label className="flex items-center gap-3">
              <span className="font-body text-[13px] text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                Volume
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="reed-slider w-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary"
              />
              <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums min-w-[34px] text-right">
                {Math.round(volume * 100)}%
              </span>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => (isActive ? stopSession() : void startSession())}
              className={`min-h-[48px] px-6 py-3 rounded-[4px] font-label text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-light-error text-light-on-error dark:bg-dark-error dark:text-dark-on-error'
                  : 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-on-primary-container'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {isActive ? 'stop' : 'mic'}
              </span>
              <span>
                {connState === 'connecting'
                  ? 'Connecting…'
                  : connState === 'live'
                  ? 'Stop translation'
                  : 'Start live translation'}
              </span>
            </button>

            <div className="flex-1 flex items-center gap-3 min-w-0">
              <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                {connState === 'live' ? 'Mic active' : connState === 'connecting' ? 'Opening session' : 'Ready'}
              </span>
              <div className="flex-1 h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                <div
                  className="h-full bg-light-primary dark:bg-dark-primary rounded-full transition-[width] duration-75"
                  style={{ width: `${Math.round(micLevel * 100)}%` }}
                />
              </div>
            </div>

            {script?.body?.trim() && (
              <button
                type="button"
                onClick={() => setShowScriptCue((prev) => !prev)}
                className="min-h-[40px] px-3.5 py-2 rounded-[4px] border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-[12px] font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0"
              >
                {showScriptCue ? 'Hide script cue' : 'Show script cue'}
              </button>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 px-4 py-3 rounded-[6px] border border-light-error/40 bg-light-error-container text-light-on-error-container dark:bg-dark-error-container/40 dark:text-dark-on-surface"
            >
              <p className="font-body text-[13px] leading-[19px]">{errorMsg}</p>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setErrorMsg(null)}
                className="shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
          )}
        </section>

        {/* Optional Active Script Reference Cue */}
        {showScriptCue && script?.body?.trim() && (
          <section className="bg-dark-surface text-dark-on-surface border border-dark-outline-variant rounded-[8px] p-4 lg:p-5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] font-semibold text-dark-primary">
                Script cue — {script.title}
              </span>
              <span className="font-body text-[12px] text-dark-on-surface-variant">
                Read aloud while translating into {activeLangLabel}
              </span>
            </div>
            <p className="font-body text-[16px] leading-[26px] text-dark-on-surface max-h-40 overflow-y-auto whitespace-pre-wrap pr-2">
              {script.body}
            </p>
          </section>
        )}

        {/* Dual Live Transcripts */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 flex flex-col gap-2 min-h-[220px]">
            <header className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Original speech
              </span>
            </header>
            <div className="flex-1 overflow-y-auto max-h-[320px] font-body text-[15px] leading-[24px] text-light-on-surface dark:text-dark-on-surface whitespace-pre-wrap">
              {inputTranscript || (
                <span className="text-light-on-surface-variant/70 dark:text-dark-on-surface-variant/70">
                  Start live translation and speak into your microphone. Your words will appear here as you speak.
                </span>
              )}
              <div ref={inputEndRef} />
            </div>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-4 flex flex-col gap-2 min-h-[220px]">
            <header className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <span className="font-label text-[12px] font-semibold text-light-primary dark:text-dark-primary">
                Translated — {activeLangLabel}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!outputTranscript.trim()}
                  onClick={() => void handleCopy()}
                  className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface disabled:opacity-40"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  disabled={!outputTranscript.trim()}
                  onClick={handleSaveAsScript}
                  className="font-label text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline disabled:opacity-40"
                >
                  {savedNotice ? 'Saved' : 'Save as script'}
                </button>
                <button
                  type="button"
                  disabled={!inputTranscript && !outputTranscript}
                  onClick={() => {
                    setInputTranscript('');
                    setOutputTranscript('');
                  }}
                  className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface disabled:opacity-40"
                >
                  Clear
                </button>
              </div>
            </header>
            <div className="flex-1 overflow-y-auto max-h-[320px] font-body text-[15px] leading-[24px] text-light-on-surface dark:text-dark-on-surface whitespace-pre-wrap">
              {outputTranscript || (
                <span className="text-light-on-surface-variant/70 dark:text-dark-on-surface-variant/70">
                  Real-time translated captions will stream here alongside spoken audio output.
                </span>
              )}
              <div ref={outputEndRef} />
            </div>
          </article>
        </section>
      </div>
    </AppShell>
  );
}
