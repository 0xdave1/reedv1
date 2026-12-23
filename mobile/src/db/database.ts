import * as SQLite from 'expo-sqlite';
import {
  countWords,
  DEFAULT_TELEPROMPTER_SETTINGS,
  type ScriptRecord,
  type TeleprompterSettings,
} from '../types/models';

const DB_NAME = 'reed_studio.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbInstance;
}

export async function initializeDatabase(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS scripts (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      word_count INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      last_position_ratio REAL NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS preferences (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_scripts_updated ON scripts(updated_at DESC);
  `);
}

interface RawScriptRow {
  id: string;
  title: string;
  content: string;
  word_count: number;
  created_at: number;
  updated_at: number;
  last_position_ratio: number;
}

function mapRow(row: RawScriptRow): ScriptRecord {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    wordCount: row.word_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastPositionRatio: row.last_position_ratio,
  };
}

export async function listScripts(searchQuery?: string): Promise<ScriptRecord[]> {
  const db = await getDatabase();
  const q = searchQuery?.trim();
  const rows = q
    ? await db.getAllAsync<RawScriptRow>(
        `SELECT * FROM scripts
         WHERE LOWER(title) LIKE LOWER(?) OR LOWER(content) LIKE LOWER(?)
         ORDER BY updated_at DESC`,
        [`%${q}%`, `%${q}%`]
      )
    : await db.getAllAsync<RawScriptRow>('SELECT * FROM scripts ORDER BY updated_at DESC');
  return rows.map(mapRow);
}

export async function insertScript(title: string, content: string): Promise<ScriptRecord> {
  const db = await getDatabase();
  const now = Date.now();
  const id = `script-${now}-${Math.random().toString(36).slice(2, 7)}`;
  const cleanTitle = title.trim() || 'Untitled script';
  const wordCount = countWords(content);

  await db.runAsync(
    `INSERT INTO scripts (id, title, content, word_count, created_at, updated_at, last_position_ratio)
     VALUES (?, ?, ?, ?, ?, ?, 0)`,
    [id, cleanTitle, content, wordCount, now, now]
  );

  return {
    id,
    title: cleanTitle,
    content,
    wordCount,
    createdAt: now,
    updatedAt: now,
    lastPositionRatio: 0,
  };
}

export async function updateScriptRecord(
  id: string,
  title: string,
  content: string
): Promise<ScriptRecord> {
  const db = await getDatabase();
  const now = Date.now();
  const cleanTitle = title.trim() || 'Untitled script';
  const wordCount = countWords(content);

  await db.runAsync(
    `UPDATE scripts SET title = ?, content = ?, word_count = ?, updated_at = ? WHERE id = ?`,
    [cleanTitle, content, wordCount, now, id]
  );

  const row = await db.getFirstAsync<RawScriptRow>('SELECT * FROM scripts WHERE id = ?', [id]);
  if (!row) {
    throw new Error(`Script ${id} not found after update.`);
  }
  return mapRow(row);
}

export async function updateScriptPosition(id: string, ratio: number): Promise<void> {
  const db = await getDatabase();
  const clamped = Math.max(0, Math.min(1, ratio));
  await db.runAsync('UPDATE scripts SET last_position_ratio = ? WHERE id = ?', [clamped, id]);
}

export async function deleteScriptRecord(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM scripts WHERE id = ?', [id]);
}

export async function loadPreferences(): Promise<TeleprompterSettings> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM preferences WHERE key = ?',
    ['teleprompter_settings']
  );
  if (!row) return DEFAULT_TELEPROMPTER_SETTINGS;
  try {
    return { ...DEFAULT_TELEPROMPTER_SETTINGS, ...(JSON.parse(row.value) as Partial<TeleprompterSettings>) };
  } catch {
    return DEFAULT_TELEPROMPTER_SETTINGS;
  }
}

export async function savePreferences(settings: TeleprompterSettings): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO preferences (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    ['teleprompter_settings', JSON.stringify(settings)]
  );
}
