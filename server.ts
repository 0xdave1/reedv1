import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI, Modality } from '@google/genai';
import type { LiveServerMessage } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';

// Dedicated v1beta Live API client (required for gemini-4-live-translate).
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const LANG_CODE_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;
const VOICE_NAME_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_AUDIO_BASE64_LEN = 512 * 1024;
const MAX_GLOSSARY_LEN = 600;

interface StartMessage {
  type: 'start';
  targetLanguageCode: string;
  voiceName?: string;
  echoTargetLanguage?: boolean;
  systemInstruction?: string;
}

interface AudioMessage {
  type: 'audio';
  data: string;
}

interface StopMessage {
  type: 'stop';
}

type ClientMessage = StartMessage | AudioMessage | StopMessage;

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function formatLiveError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'Live translation error.');
  if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(raw)) {
    return 'Unable to authorize the Gemini API key. Check your key in Settings > Secrets.';
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return 'Rate limit or quota reached for Live Translation. Please wait a moment and try again.';
  }
  return raw;
}

function attachLiveTranslateBridge(server: http.Server) {
  const wss = new WebSocketServer({
    server,
    path: '/api/live-translate',
    maxPayload: 2 * 1024 * 1024,
  });

  wss.on('connection', (clientWs: WebSocket) => {
    let closed = false;
    let activeSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let sessionPromise: Promise<Awaited<ReturnType<typeof liveAi.live.connect>>> | null = null;

    const closeGeminiSession = () => {
      if (activeSession) {
        try {
          activeSession.close();
        } catch {
          // ignore close errors
        }
        activeSession = null;
      } else if (sessionPromise) {
        const p = sessionPromise;
        p.then((s) => {
          try {
            s.close();
          } catch {
            // ignore close errors
          }
        }).catch(() => {});
      }
      sessionPromise = null;
    };

    const startSession = (msg: StartMessage) => {
      closeGeminiSession();

      if (!process.env.GEMINI_API_KEY) {
        sendJson(clientWs, {
          type: 'error',
          message: 'GEMINI_API_KEY is not configured. Check your key in Settings > Secrets.',
        });
        return;
      }

      const targetLanguageCode = typeof msg.targetLanguageCode === 'string'
        ? msg.targetLanguageCode.trim()
        : '';
      if (!LANG_CODE_RE.test(targetLanguageCode)) {
        sendJson(clientWs, {
          type: 'error',
          message: 'Please choose a valid target language code.',
        });
        return;
      }

      const rawVoice = typeof msg.voiceName === 'string' ? msg.voiceName.trim() : '';
      const usePresetVoice = rawVoice.length > 0 && rawVoice !== 'mirror';
      if (usePresetVoice && !VOICE_NAME_RE.test(rawVoice)) {
        sendJson(clientWs, {
          type: 'error',
          message: 'Invalid preset voice selection.',
        });
        return;
      }

      const echoTargetLanguage = Boolean(msg.echoTargetLanguage);
      const glossary = typeof msg.systemInstruction === 'string'
        ? msg.systemInstruction.trim().slice(0, MAX_GLOSSARY_LEN)
        : '';

      const config: {
        responseModalities: Modality[];
        inputAudioTranscription: Record<string, never>;
        outputAudioTranscription: Record<string, never>;
        translationConfig: {
          targetLanguageCode: string;
          echoTargetLanguage: boolean;
        };
        speechConfig?: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: string;
            };
          };
        };
        systemInstruction?: string;
      } = {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        translationConfig: {
          targetLanguageCode,
          echoTargetLanguage,
        },
      };

      if (usePresetVoice) {
        config.speechConfig = {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: rawVoice,
            },
          },
        };
      }

      if (glossary.length > 0) {
        config.systemInstruction = glossary;
      }

      sendJson(clientWs, { type: 'status', status: 'connecting' });

      const pending = liveAi.live.connect({
        model: 'gemini-4-live-translate',
        config,
        callbacks: {
          onopen: () => {
            if (!closed) {
              sendJson(clientWs, { type: 'status', status: 'connected' });
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (closed) return;
            const content = message.serverContent;
            if (!content) return;

            if (content.inputTranscription?.text) {
              sendJson(clientWs, {
                type: 'inputTranscript',
                text: content.inputTranscription.text,
              });
            }
            if (content.outputTranscription?.text) {
              sendJson(clientWs, {
                type: 'outputTranscript',
                text: content.outputTranscription.text,
              });
            }
            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendJson(clientWs, {
                  type: 'audio',
                  data: part.inlineData.data,
                });
              }
            }
            if (content.interrupted) {
              sendJson(clientWs, { type: 'interrupted' });
            }
            if (content.turnComplete) {
              sendJson(clientWs, { type: 'turnComplete' });
            }
          },
          onerror: (event: ErrorEvent) => {
            if (closed) return;
            sendJson(clientWs, {
              type: 'error',
              message: formatLiveError(event?.error ?? event?.message ?? 'Live translation connection error.'),
            });
          },
          onclose: (event: CloseEvent) => {
            if (closed) return;
            activeSession = null;
            sessionPromise = null;
            const reason = event?.reason?.trim();
            if (event?.code && event.code !== 1000 && event.code !== 1005) {
              sendJson(clientWs, {
                type: 'error',
                message: formatLiveError(reason || `Translation session closed (code ${event.code}).`),
              });
            }
            sendJson(clientWs, { type: 'status', status: 'disconnected' });
          },
        },
      });

      sessionPromise = pending;
      pending
        .then((session) => {
          if (closed || sessionPromise !== pending) {
            try {
              session.close();
            } catch {
              // ignore close errors
            }
            return;
          }
          activeSession = session;
        })
        .catch((err) => {
          if (closed) return;
          sessionPromise = null;
          sendJson(clientWs, {
            type: 'error',
            message: formatLiveError(err),
          });
          sendJson(clientWs, { type: 'status', status: 'disconnected' });
        });
    };

    clientWs.on('message', (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientMessage;
      } catch {
        sendJson(clientWs, { type: 'error', message: 'Malformed WebSocket message.' });
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'start') {
        startSession(msg);
      } else if (msg.type === 'audio') {
        if (typeof msg.data !== 'string' || msg.data.length === 0 || msg.data.length > MAX_AUDIO_BASE64_LEN) {
          return;
        }
        const pending = sessionPromise;
        if (!pending) return;
        pending
          .then((session) => {
            if (!closed && sessionPromise === pending) {
              session.sendRealtimeInput({
                audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
              });
            }
          })
          .catch(() => {});
      } else if (msg.type === 'stop') {
        closeGeminiSession();
        sendJson(clientWs, { type: 'status', status: 'disconnected' });
      }
    });

    clientWs.on('close', () => {
      closed = true;
      closeGeminiSession();
    });

    clientWs.on('error', () => {
      closed = true;
      closeGeminiSession();
    });
  });
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const server = http.createServer(app);
  attachLiveTranslateBridge(server);

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`REED server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
