import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

let opening: Promise<SQLiteDatabase> | null = null;

function database() {
  opening ??= openDatabaseAsync('machine-health.db').then(async (db) => {
    await db.execAsync(
      'CREATE TABLE IF NOT EXISTS store (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)',
    );
    return db;
  });
  return opening;
}

export async function getItem(key: string) {
  const row = await (
    await database()
  ).getFirstAsync<{ value: string }>('SELECT value FROM store WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setItem(key: string, value: string) {
  await (
    await database()
  ).runAsync('INSERT OR REPLACE INTO store (key, value) VALUES (?, ?)', key, value);
}

export async function itemsStartingWith(prefix: string) {
  return (await database()).getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM store WHERE substr(key, 1, ?) = ?',
    prefix.length,
    prefix,
  );
}

export async function removeStartingWith(prefix: string) {
  await (
    await database()
  ).runAsync('DELETE FROM store WHERE substr(key, 1, ?) = ?', prefix.length, prefix);
}
