import { useEffect, useState, useCallback } from 'react';
import { DEFAULT_SETTINGS, SEED_SCRIPTS } from '../data/seedScripts';
import type { RecordingTake, Script, StudioSettings } from '../types/reed';

const STORAGE_KEYS = {
  scripts: 'reed_scripts_v1',
  settings: 'reed_settings_v1',
  activeScriptId: 'reed_active_script_v1',
  onboarded: 'reed_onboarded_v1',
  takeCount: 'reed_take_count_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useReedStore() {
  const [scripts, setScripts] = useState<Script[]>(() =>
    readStorage<Script[]>(STORAGE_KEYS.scripts, SEED_SCRIPTS)
  );
  const [settings, setSettings] = useState<StudioSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<StudioSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [activeScriptId, setActiveScriptId] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.activeScriptId, SEED_SCRIPTS[0].id)
  );
  const [hasOnboarded, setHasOnboarded] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.onboarded, false)
  );
  const [takeCount, setTakeCount] = useState<number>(() =>
    readStorage<number>(STORAGE_KEYS.takeCount, 0)
  );
  const [lastTake, setLastTake] = useState<RecordingTake | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.scripts, JSON.stringify(scripts));
    } catch {
      // ignore storage errors
    }
  }, [scripts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activeScriptId, JSON.stringify(activeScriptId));
    } catch {
      // ignore storage errors
    }
  }, [activeScriptId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.onboarded, JSON.stringify(hasOnboarded));
    } catch {
      // ignore storage errors
    }
  }, [hasOnboarded]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.takeCount, JSON.stringify(takeCount));
    } catch {
      // ignore storage errors
    }
  }, [takeCount]);

  // Apply dark mode class when user toggles Appearance in Settings
  useEffect(() => {
    const root = document.documentElement;
    if (settings.appearance === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.appearance]);

  const activeScript = scripts.find((s) => s.id === activeScriptId) ?? scripts[0] ?? null;

  const updateSettings = useCallback((patch: Partial<StudioSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const createScript = useCallback((): Script => {
    const newScript: Script = {
      id: `script-${Date.now()}`,
      title: 'Untitled script',
      body: '',
      updatedAtLabel: 'Just now',
      updatedAtTs: Date.now(),
      isRecent: true,
      lastProgress: 0,
    };
    setScripts((prev) => [newScript, ...prev]);
    setActiveScriptId(newScript.id);
    return newScript;
  }, []);

  const saveScript = useCallback((id: string, title: string, body: string) => {
    setScripts((prev) => {
      const exists = prev.some((s) => s.id === id);
      if (!exists) {
        return [
          {
            id,
            title: title.trim() || 'Untitled script',
            body,
            updatedAtLabel: 'Today',
            updatedAtTs: Date.now(),
            isRecent: true,
            lastProgress: 0,
          },
          ...prev,
        ];
      }
      return prev.map((s) =>
        s.id === id
          ? {
              ...s,
              title: title.trim() || 'Untitled script',
              body,
              updatedAtLabel: 'Today',
              updatedAtTs: Date.now(),
              isRecent: true,
            }
          : s
      );
    });
  }, []);

  const updateScriptProgress = useCallback((id: string, progress: number) => {
    const clamped = Math.max(0, Math.min(1, progress));
    setScripts((prev) => {
      const target = prev.find((s) => s.id === id);
      if (!target || Math.abs((target.lastProgress ?? 0) - clamped) < 0.001) {
        return prev;
      }
      return prev.map((s) => (s.id === id ? { ...s, lastProgress: clamped } : s));
    });
  }, []);

  const duplicateScript = useCallback((id: string) => {
    setScripts((prev) => {
      const target = prev.find((s) => s.id === id);
      if (!target) return prev;
      const copy: Script = {
        ...target,
        id: `script-${Date.now()}`,
        title: `${target.title} (Copy)`,
        updatedAtLabel: 'Just now',
        updatedAtTs: Date.now(),
        isRecent: true,
      };
      const idx = prev.findIndex((s) => s.id === id);
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }, []);

  const deleteScript = useCallback((id: string) => {
    setScripts((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (activeScriptId === id && filtered.length > 0) {
        setActiveScriptId(filtered[0].id);
      }
      return filtered;
    });
  }, [activeScriptId]);

  const recordTake = useCallback(
    (take: Omit<RecordingTake, 'id' | 'takeNumber' | 'createdAt'>) => {
      const nextNum = takeCount + 1;
      setTakeCount(nextNum);
      const created: RecordingTake = {
        ...take,
        id: `take-${Date.now()}`,
        takeNumber: nextNum,
        createdAt: Date.now(),
      };
      setLastTake((prev) => {
        if (prev?.videoUrl && prev.videoUrl.startsWith('blob:')) {
          URL.revokeObjectURL(prev.videoUrl);
        }
        return created;
      });
      return created;
    },
    [takeCount]
  );

  const restoreSampleScripts = useCallback(() => {
    setScripts(SEED_SCRIPTS);
    setActiveScriptId(SEED_SCRIPTS[0].id);
  }, []);

  return {
    scripts,
    activeScript,
    activeScriptId,
    setActiveScriptId,
    settings,
    updateSettings,
    hasOnboarded,
    setHasOnboarded,
    lastTake,
    recordTake,
    createScript,
    saveScript,
    updateScriptProgress,
    duplicateScript,
    deleteScript,
    restoreSampleScripts,
  };
}
