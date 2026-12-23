import { create } from 'zustand';
import {
  deleteScriptRecord,
  initializeDatabase,
  insertScript,
  listScripts,
  loadPreferences,
  savePreferences,
  updateScriptPosition,
  updateScriptRecord,
} from '../db/database';
import {
  DEFAULT_TELEPROMPTER_SETTINGS,
  type RecordingTake,
  type ScriptRecord,
  type TeleprompterSettings,
} from '../types/models';

interface ReedState {
  isHydrated: boolean;
  isLoading: boolean;
  error: string | null;
  scripts: ScriptRecord[];
  activeScriptId: string | null;
  settings: TeleprompterSettings;
  lastTake: RecordingTake | null;

  hydrate: () => Promise<void>;
  clearError: () => void;
  setActiveScriptId: (id: string | null) => void;
  createScript: (title?: string, content?: string) => Promise<ScriptRecord>;
  saveScript: (id: string, title: string, content: string) => Promise<void>;
  renameScript: (id: string, title: string) => Promise<void>;
  duplicateScript: (id: string) => Promise<ScriptRecord | null>;
  deleteScript: (id: string) => Promise<void>;
  setScriptPosition: (id: string, ratio: number) => Promise<void>;
  updateSettings: (patch: Partial<TeleprompterSettings>) => Promise<void>;
  setLastTake: (take: RecordingTake | null) => void;
}

export const useReedStore = create<ReedState>((set, get) => ({
  isHydrated: false,
  isLoading: false,
  error: null,
  scripts: [],
  activeScriptId: null,
  settings: DEFAULT_TELEPROMPTER_SETTINGS,
  lastTake: null,

  hydrate: async () => {
    set({ isLoading: true, error: null });
    try {
      await initializeDatabase();
      const [scripts, settings] = await Promise.all([listScripts(), loadPreferences()]);
      set({
        scripts,
        settings,
        activeScriptId: scripts[0]?.id ?? null,
        isHydrated: true,
        isLoading: false,
      });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to initialize local database.',
        isLoading: false,
        isHydrated: true,
      });
    }
  },

  clearError: () => set({ error: null }),
  setActiveScriptId: (id) => set({ activeScriptId: id }),

  createScript: async (title = 'Untitled script', content = '') => {
    const created = await insertScript(title, content);
    set((state) => ({
      scripts: [created, ...state.scripts],
      activeScriptId: created.id,
    }));
    return created;
  },

  saveScript: async (id, title, content) => {
    try {
      const updated = await updateScriptRecord(id, title, content);
      set((state) => ({
        scripts: [updated, ...state.scripts.filter((s) => s.id !== id)],
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to save script.' });
    }
  },

  renameScript: async (id, title) => {
    const current = get().scripts.find((s) => s.id === id);
    if (!current) return;
    await get().saveScript(id, title, current.content);
  },

  duplicateScript: async (id) => {
    const target = get().scripts.find((s) => s.id === id);
    if (!target) return null;
    const copy = await insertScript(`${target.title} (Copy)`, target.content);
    set((state) => ({
      scripts: [copy, ...state.scripts],
    }));
    return copy;
  },

  deleteScript: async (id) => {
    await deleteScriptRecord(id);
    set((state) => {
      const next = state.scripts.filter((s) => s.id !== id);
      return {
        scripts: next,
        activeScriptId:
          state.activeScriptId === id ? (next[0]?.id ?? null) : state.activeScriptId,
      };
    });
  },

  setScriptPosition: async (id, ratio) => {
    const clamped = Math.max(0, Math.min(1, ratio));
    const current = get().scripts.find((s) => s.id === id);
    if (!current || Math.abs(current.lastPositionRatio - clamped) < 0.002) return;
    await updateScriptPosition(id, clamped);
    set((state) => ({
      scripts: state.scripts.map((s) =>
        s.id === id ? { ...s, lastPositionRatio: clamped } : s
      ),
    }));
  },

  updateSettings: async (patch) => {
    const next = { ...get().settings, ...patch };
    set({ settings: next });
    try {
      await savePreferences(next);
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to persist preferences.' });
    }
  },

  setLastTake: (take) => set({ lastTake: take }),
}));
