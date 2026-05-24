import { createClient, type Client } from '@libsql/client';

let client: Client;

export function getDb(): Client {
  if (!client) {
    client = createClient({
      url: process.env.TURSO_DATABASE_URL!,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }
  return client;
}

export async function initSchema() {
  const db = getDb();
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('manager', 'bartender')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS shift_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      day_of_week INTEGER NOT NULL CHECK(day_of_week BETWEEN 0 AND 6),
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      bartenders_needed INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS scheduling_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      day_of_week INTEGER CHECK(day_of_week BETWEEN 0 AND 6),
      value INTEGER,
      label TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS availability (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      unavailable_dates TEXT NOT NULL DEFAULT '[]',
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, year, month)
    );

    CREATE TABLE IF NOT EXISTS schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      published INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(year, month)
    );

    CREATE TABLE IF NOT EXISTS schedule_shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      schedule_id INTEGER NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      shift_template_id INTEGER NOT NULL REFERENCES shift_templates(id),
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shift_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      schedule_shift_id INTEGER NOT NULL REFERENCES schedule_shifts(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      conflict INTEGER NOT NULL DEFAULT 0,
      UNIQUE(schedule_shift_id, user_id)
    );
  `);
}

// Convenience helpers that mirror the better-sqlite3 API but async
type SqlArgs = (string | number | boolean | null)[];

export async function dbGet<T>(sql: string, args: SqlArgs = []): Promise<T | undefined> {
  const db = getDb();
  const result = await db.execute({ sql, args });
  return result.rows[0] as T | undefined;
}

export async function dbAll<T>(sql: string, args: SqlArgs = []): Promise<T[]> {
  const db = getDb();
  const result = await db.execute({ sql, args });
  return result.rows as T[];
}

export async function dbRun(sql: string, args: SqlArgs = []): Promise<{ lastInsertRowid: number }> {
  const db = getDb();
  const result = await db.execute({ sql, args });
  return { lastInsertRowid: Number(result.lastInsertRowid) };
}

export async function dbBatch(statements: Array<{ sql: string; args?: SqlArgs }>) {
  const db = getDb();
  await db.batch(statements.map(s => ({ sql: s.sql, args: s.args ?? [] })), 'write');
}
