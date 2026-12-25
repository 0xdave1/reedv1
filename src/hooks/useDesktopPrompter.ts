import { useEffect, useState, useCallback } from 'react';
import type { Script, StudioSettings } from '../types/reed';
import type { ReedDesktopState, ReedPrompterPayload } from '../types/desktop';

export function buildPrompterPayload(
  script: Script | null,
  settings: StudioSettings
): ReedPrompterPayload {
  return {
    title: script?.title ?? 'Untitled script',
    body: script?.body ?? '',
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

export function useDesktopPrompter(script: Script | null, settings: StudioSettings) {
  const api = typeof window !== 'undefined' ? window.reedDesktop : undefined;
  const isDesktop = Boolean(api?.isDesktop);
  const [desktopState, setDesktopState] = useState<ReedDesktopState>({
    prompterOpen: false,
    alwaysOnTop: true,
    clickThrough: false,
    platform: api?.platform ?? '',
  });

  useEffect(() => {
    if (!api) return;
    let active = true;
    void api.getState().then((initial) => {
      if (active) setDesktopState(initial);
    });
    const unsubscribe = api.onStateChange((next) => {
      setDesktopState(next);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [api]);

  useEffect(() => {
    if (!api || !desktopState.prompterOpen) return;
    api.syncPrompter(buildPrompterPayload(script, settings));
  }, [api, desktopState.prompterOpen, script, settings]);

  const toggleFloatingPrompter = useCallback(async () => {
    if (!api) return;
    if (desktopState.prompterOpen) {
      const next = await api.closePrompter();
      setDesktopState(next);
    } else {
      const next = await api.openPrompter(buildPrompterPayload(script, settings));
      setDesktopState(next);
    }
  }, [api, desktopState.prompterOpen, script, settings]);

  return {
    isDesktop,
    desktopState,
    toggleFloatingPrompter,
  };
}
