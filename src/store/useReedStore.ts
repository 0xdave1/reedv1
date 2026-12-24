import { useEffect, useState, useCallback, useRef } from 'react';
import { DEFAULT_SETTINGS } from './defaults';
import { useFirebaseAuth } from '../firebase/FirebaseAuthContext';
import {
  createCloudScript,
  deleteCloudScript,
  fetchUserScripts,
  fetchUserSettings,
  saveCloudScriptContent,
  saveCloudScriptProgress,
  saveCloudSettings,
  sanitizeBody,
  sanitizeTitle,
  syncUserProfile,
} from '../firebase/cloudSync';
import { getQuotaUpgradeUrl, isQuotaExceededError } from '../firebase/errors';
import type { RecordingTake, Script, StudioSettings } from '../types/reed';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

const STORAGE_KEYS = {
  scripts: 'reed_scripts_v2',
  settings: 'reed_settings_v2',
  activeScriptId: 'reed_active_script_v2',
  onboarded: 'reed_onboarded_v2',
  takeCount: 'reed_take_count_v2',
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
  const { authReady, user } = useFirebaseAuth();

  const [scripts, setScripts] = useState<Script[]>(() =>
    readStorage<Script[]>(STORAGE_KEYS.scripts, [])
  );
  const [settings, setSettings] = useState<StudioSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<StudioSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [activeScriptId, setActiveScriptId] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.activeScriptId, null)
  );
  const [hasOnboarded, setHasOnboarded] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.onboarded, false)
  );
  const [takeCount, setTakeCount] = useState<number>(() =>
    readStorage<number>(STORAGE_KEYS.takeCount, 0)
  );
  const [lastTake, setLastTake] = useState<RecordingTake | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [quotaUrl, setQuotaUrl] = useState<string | null>(null);

  const cloudUidRef = useRef<string | null>(null);
  const syncedUidRef = useRef<string | null>(null);
  const settingsTimerRef = useRef<number | null>(null);
  const settingsRef = useRef<StudioSettings>(settings);
  settingsRef.current = settings;
  const onboardedRef = useRef<boolean>(hasOnboarded);
  onboardedRef.current = hasOnboarded;
  const scriptsRef = useRef<Script[]>(scripts);
  scriptsRef.current = scripts;

  const canSyncCloud = Boolean(authReady && user?.uid && user.emailVerified);
  cloudUidRef.current = canSyncCloud && user ? user.uid : null;

  const handleSyncFailure = useCallback((err: unknown) => {
    setSyncStatus('error');
    if (isQuotaExceededError(err)) {
      setSyncError(
        'Daily Firestore quota reached. Quota resets daily at midnight Pacific.'
      );
      setQuotaUrl(getQuotaUpgradeUrl());
      return;
    }
    setQuotaUrl(null);
    setSyncError(err instanceof Error ? err.message : 'Cloud sync failed.');
  }, []);

  // Persist local cache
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

  useEffect(() => {
    const root = document.documentElement;
    if (settings.appearance === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.appearance]);

  // One-time cloud hydration when user signs in
  useEffect(() => {
    if (!authReady) return;
    if (!user || !user.emailVerified) {
      syncedUidRef.current = null;
      setSyncStatus('local');
      setSyncError(null);
      setQuotaUrl(null);
      return;
    }
    if (syncedUidRef.current === user.uid) return;
    syncedUidRef.current = user.uid;

    let cancelled = false;
    setSyncStatus('syncing');
    setSyncError(null);
    setQuotaUrl(null);

    (async () => {
      try {
        await syncUserProfile(user);
        const [cloudScripts, cloudPrefs] = await Promise.all([
          fetchUserScripts(user.uid),
          fetchUserSettings(user.uid),
        ]);
        if (cancelled) return;

        if (cloudScripts.length > 0) {
          setScripts(cloudScripts);
          setActiveScriptId((curr) =>
            curr && cloudScripts.some((s) => s.id === curr)
              ? curr
              : (cloudScripts[0]?.id ?? null)
          );
        } else if (scriptsRef.current.length > 0) {
          // One-time migration of up to 10 local scripts into the new cloud library
          const toMigrate = scriptsRef.current.slice(0, 10);
          await Promise.all(toMigrate.map((s) => createCloudScript(user.uid, s)));
        }

        if (cloudPrefs) {
          setSettings(cloudPrefs.settings);
          setHasOnboarded(cloudPrefs.hasOnboarded);
        } else {
          await saveCloudSettings(user.uid, settingsRef.current, onboardedRef.current);
        }

        if (!cancelled) {
          setSyncStatus('synced');
        }
      } catch (err) {
        if (!cancelled) {
          handleSyncFailure(err);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, handleSyncFailure]);

  // Debounced cloud settings save (avoids per-tick slider writes)
  const scheduleSettingsSync = useCallback(
    (nextSettings: StudioSettings, nextOnboarded: boolean) => {
      const uid = cloudUidRef.current;
      if (!uid) return;
      if (settingsTimerRef.current) {
        window.clearTimeout(settingsTimerRef.current);
      }
      setSyncStatus('syncing');
      settingsTimerRef.current = window.setTimeout(() => {
        settingsTimerRef.current = null;
        void saveCloudSettings(uid, nextSettings, nextOnboarded)
          .then(() => {
            setSyncStatus('synced');
            setSyncError(null);
            setQuotaUrl(null);
          })
          .catch(handleSyncFailure);
      }, 1200);
    },
    [handleSyncFailure]
  );

  useEffect(() => {
    return () => {
      if (settingsTimerRef.current) {
        window.clearTimeout(settingsTimerRef.current);
      }
    };
  }, []);

  const activeScript = scripts.find((s) => s.id === activeScriptId) ?? scripts[0] ?? null;

  const updateSettings = useCallback(
    (patch: Partial<StudioSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        scheduleSettingsSync(next, onboardedRef.current);
        return next;
      });
    },
    [scheduleSettingsSync]
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    scheduleSettingsSync(DEFAULT_SETTINGS, onboardedRef.current);
  }, [scheduleSettingsSync]);

  const updateHasOnboarded = useCallback(
    (value: boolean) => {
      setHasOnboarded(value);
      scheduleSettingsSync(settingsRef.current, value);
    },
    [scheduleSettingsSync]
  );

  const createScript = useCallback((): Script => {
    const newScript: Script = {
      id: `script-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: 'Untitled script',
      body: '',
      updatedAtLabel: 'Just now',
      updatedAtTs: Date.now(),
      isRecent: true,
      lastProgress: 0,
    };
    setScripts((prev) => [newScript, ...prev]);
    setActiveScriptId(newScript.id);

    const uid = cloudUidRef.current;
    if (uid) {
      setSyncStatus('syncing');
      void createCloudScript(uid, newScript)
        .then(() => {
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch(handleSyncFailure);
    }
    return newScript;
  }, [handleSyncFailure]);

  const saveScript = useCallback(
    (id: string, title: string, body: string) => {
      const cleanTitle = sanitizeTitle(title);
      const cleanBody = sanitizeBody(body);

      setScripts((prev) => {
        const exists = prev.some((s) => s.id === id);
        const updatedEntry: Script = {
          id,
          title: cleanTitle,
          body: cleanBody,
          updatedAtLabel: 'Today',
          updatedAtTs: Date.now(),
          isRecent: true,
          lastProgress: prev.find((s) => s.id === id)?.lastProgress ?? 0,
        };
        if (!exists) {
          return [updatedEntry, ...prev];
        }
        return prev.map((s) => (s.id === id ? updatedEntry : s));
      });

      const uid = cloudUidRef.current;
      if (uid) {
        setSyncStatus('syncing');
        void saveCloudScriptContent(uid, id, cleanTitle, cleanBody)
          .then(() => {
            setSyncStatus('synced');
            setSyncError(null);
          })
          .catch(handleSyncFailure);
      }
    },
    [handleSyncFailure]
  );

  const updateScriptProgress = useCallback(
    (id: string, progress: number) => {
      const clamped = Math.max(0, Math.min(1, progress));
      const target = scriptsRef.current.find((s) => s.id === id);
      if (!target || Math.abs((target.lastProgress ?? 0) - clamped) < 0.001) {
        return;
      }
      setScripts((prev) =>
        prev.map((s) => (s.id === id ? { ...s, lastProgress: clamped } : s))
      );

      const uid = cloudUidRef.current;
      if (uid) {
        void saveCloudScriptProgress(uid, id, clamped).catch(handleSyncFailure);
      }
    },
    [handleSyncFailure]
  );

  const duplicateScript = useCallback(
    (id: string) => {
      const target = scriptsRef.current.find((s) => s.id === id);
      if (!target) return;
      const copy: Script = {
        ...target,
        id: `script-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: sanitizeTitle(`${target.title} (Copy)`),
        updatedAtLabel: 'Just now',
        updatedAtTs: Date.now(),
        isRecent: true,
      };
      setScripts((prev) => {
        const idx = prev.findIndex((s) => s.id === id);
        if (idx === -1) return [copy, ...prev];
        const next = [...prev];
        next.splice(idx + 1, 0, copy);
        return next;
      });

      const uid = cloudUidRef.current;
      if (uid) {
        setSyncStatus('syncing');
        void createCloudScript(uid, copy)
          .then(() => {
            setSyncStatus('synced');
            setSyncError(null);
          })
          .catch(handleSyncFailure);
      }
    },
    [handleSyncFailure]
  );

  const deleteScript = useCallback(
    (id: string) => {
      setScripts((prev) => {
        const filtered = prev.filter((s) => s.id !== id);
        setActiveScriptId((curr) => (curr === id ? (filtered[0]?.id ?? null) : curr));
        return filtered;
      });

      const uid = cloudUidRef.current;
      if (uid) {
        setSyncStatus('syncing');
        void deleteCloudScript(uid, id)
          .then(() => {
            setSyncStatus('synced');
            setSyncError(null);
          })
          .catch(handleSyncFailure);
      }
    },
    [handleSyncFailure]
  );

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

  const clearLastTake = useCallback(() => {
    setLastTake((prev) => {
      if (prev?.videoUrl && prev.videoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(prev.videoUrl);
      }
      return null;
    });
  }, []);

  return {
    scripts,
    activeScript,
    activeScriptId,
    setActiveScriptId,
    settings,
    updateSettings,
    resetSettings,
    hasOnboarded,
    setHasOnboarded: updateHasOnboarded,
    lastTake,
    recordTake,
    clearLastTake,
    createScript,
    saveScript,
    updateScriptProgress,
    duplicateScript,
    deleteScript,
    syncStatus,
    syncError,
    quotaUrl,
  };
}
