import { useEffect, useState, useCallback, useRef } from 'react';
import type { Script, StudioSettings } from '../types/reed';
import type { ReedDesktopState, ReedFloatSize, ReedPrompterPayload } from '../types/desktop';
import { mountDocumentPipPrompter, type PipController } from '../utils/pipPrompter';
import { useFloatWindowSize } from './useFloatWindowSize';

export type FloatMode = 'electron' | 'pip' | 'unsupported';

// Shared singleton so the floating PiP window persists across screen transitions in the app.
let activePipController: PipController | null = null;
const pipListeners = new Set<(isOpen: boolean) => void>();

function notifyPipListeners(isOpen: boolean) {
  pipListeners.forEach((fn) => fn(isOpen));
}

export function buildPrompterPayload(
  script: Script | null,
  settings: StudioSettings,
  windowSize?: ReedFloatSize
): ReedPrompterPayload {
  return {
    title: script?.title ?? 'Untitled script',
    body: script?.body ?? '',
    windowSize,
    settings: {
      wpm: settings.wpm,
      fontSize: settings.fontSize,
      fontFamily: settings.fontFamily,
      fontWeight: settings.fontWeight,
      textAlign: settings.textAlign,
      lineSpacing: settings.lineSpacing,
      textColor: settings.textColor,
      bgTransparency: settings.bgTransparency,
      mirrorText: settings.mirrorText,
      countdown: settings.countdown,
      readingWidth: settings.readingWidth,
    },
  };
}

export function detectFloatMode(): FloatMode {
  if (typeof window === 'undefined') return 'unsupported';
  if (window.reedDesktop?.isDesktop) return 'electron';
  if (typeof window.documentPictureInPicture?.requestWindow === 'function') return 'pip';
  return 'unsupported';
}

export function useDesktopPrompter(
  script: Script | null,
  settings: StudioSettings,
  onUpdateSettings?: (patch: Partial<StudioSettings>) => void
) {
  const electronApi = typeof window !== 'undefined' ? window.reedDesktop : undefined;
  const floatMode = detectFloatMode();
  const isDesktop = floatMode === 'electron';
  const [floatError, setFloatError] = useState<string | null>(null);
  const { floatSize, updateFloatSize } = useFloatWindowSize();

  const [desktopState, setDesktopState] = useState<ReedDesktopState>({
    prompterOpen: false,
    alwaysOnTop: true,
    clickThrough: false,
    platform: electronApi?.platform ?? '',
  });

  const [pipOpen, setPipOpen] = useState<boolean>(() =>
    Boolean(activePipController && !activePipController.win.closed)
  );

  const onUpdateSettingsRef = useRef(onUpdateSettings);
  onUpdateSettingsRef.current = onUpdateSettings;
  const floatSizeRef = useRef(floatSize);
  floatSizeRef.current = floatSize;

  // Subscribe to Electron desktop state and bidirectional settings/size updates
  useEffect(() => {
    if (!electronApi) return;
    let active = true;
    void electronApi.getState().then((initial) => {
      if (active) setDesktopState(initial);
    });
    const unsubscribeState = electronApi.onStateChange((next) => {
      setDesktopState(next);
    });
    const unsubscribeSettings = electronApi.onPrompterSettingsChange((patch) => {
      onUpdateSettingsRef.current?.(patch);
    });
    const unsubscribeSize = electronApi.onPrompterSizeChange((nextSize) => {
      updateFloatSize(nextSize);
    });
    return () => {
      active = false;
      unsubscribeState();
      unsubscribeSettings();
      unsubscribeSize();
    };
  }, [electronApi, updateFloatSize]);

  // Subscribe to shared Document PiP window open/close state
  useEffect(() => {
    const listener = (open: boolean) => setPipOpen(open);
    pipListeners.add(listener);
    setPipOpen(Boolean(activePipController && !activePipController.win.closed));
    return () => {
      pipListeners.delete(listener);
    };
  }, []);

  // Keep open floating window synced live when script or settings change
  useEffect(() => {
    if (electronApi && desktopState.prompterOpen) {
      electronApi.syncPrompter(buildPrompterPayload(script, settings));
    }
    if (activePipController && !activePipController.win.closed) {
      activePipController.update(script, settings);
    }
  }, [electronApi, desktopState.prompterOpen, pipOpen, script, settings]);

  const isFloatingOpen = isDesktop ? desktopState.prompterOpen : pipOpen;

  const setFloatWindowSize = useCallback(
    (patch: Partial<ReedFloatSize>) => {
      const next = updateFloatSize(patch);
      if (electronApi && desktopState.prompterOpen) {
        electronApi.setPrompterSize(next);
      }
      if (activePipController && !activePipController.win.closed) {
        activePipController.resize(next);
      }
    },
    [electronApi, desktopState.prompterOpen, updateFloatSize]
  );

  const toggleFloatingPrompter = useCallback(async () => {
    setFloatError(null);

    if (electronApi) {
      if (desktopState.prompterOpen) {
        const next = await electronApi.closePrompter();
        setDesktopState(next);
      } else {
        const next = await electronApi.openPrompter(
          buildPrompterPayload(script, settings, floatSizeRef.current)
        );
        setDesktopState(next);
      }
      return;
    }

    if (activePipController && !activePipController.win.closed) {
      activePipController.close();
      activePipController = null;
      notifyPipListeners(false);
      return;
    }

    const pipApi = typeof window !== 'undefined' ? window.documentPictureInPicture : undefined;
    if (!pipApi || typeof pipApi.requestWindow !== 'function') {
      setFloatError(
        'Your browser does not support always-on-top floating windows. Open REED in Chrome or Edge on Windows/macOS, or run the native desktop app in /desktop/.'
      );
      return;
    }

    try {
      const initialSize = floatSizeRef.current;
      const pipWin = await pipApi.requestWindow({
        width: initialSize.width,
        height: initialSize.height,
        disallowReturnToOpener: false,
      });

      const controller = mountDocumentPipPrompter(
        pipWin,
        script,
        settings,
        initialSize,
        (patch) => onUpdateSettingsRef.current?.(patch),
        (nextSize) => updateFloatSize(nextSize),
        () => {
          if (activePipController?.win === pipWin) {
            activePipController = null;
          }
          notifyPipListeners(false);
        }
      );

      activePipController = controller;
      notifyPipListeners(true);
    } catch (err) {
      const inIframe = typeof window !== 'undefined' && window.self !== window.top;
      if (inIframe) {
        setFloatError(
          'Floating over other apps is blocked inside an embedded preview. Open REED directly in its own Chrome or Edge tab (or install the app) to pop out a window above your laptop camera.'
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Unable to open floating window.';
        setFloatError(msg);
      }
    }
  }, [electronApi, desktopState.prompterOpen, script, settings, updateFloatSize]);

  const clearFloatError = useCallback(() => setFloatError(null), []);

  return {
    isDesktop,
    floatMode,
    canFloatInBrowser: floatMode === 'pip',
    isFloatingOpen,
    desktopState,
    floatSize,
    setFloatWindowSize,
    floatError,
    clearFloatError,
    toggleFloatingPrompter,
  };
}
