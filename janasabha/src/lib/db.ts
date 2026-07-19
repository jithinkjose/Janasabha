import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { REPRESENTATIVES } from '@/lib/representatives';

const DB_PATH =
  process.env.DB_PATH ?? path.join(process.cwd(), 'data', 'janasabha.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initSchema(db);
  }
  return db;
}

function columnExists(db: Database.Database, table: string, column: string): boolean {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return rows.some((r) => r.name === column);
}

function normalizeSeedPhone(raw: string | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length >= 11) return `+${digits}`;
  return null;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS petitions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      citizen_name TEXT NOT NULL DEFAULT 'Anonymous',
      phone_number TEXT,
      transcript TEXT NOT NULL,
      draft_text TEXT NOT NULL,
      final_text TEXT,
      category TEXT NOT NULL DEFAULT 'General',
      state TEXT,
      body_type TEXT,
      member_name TEXT NOT NULL DEFAULT 'Ward Councillor (Demo)',
      status TEXT NOT NULL DEFAULT 'New',
      member_comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone_number TEXT NOT NULL UNIQUE,
      state TEXT,
      body_type TEXT,
      seat TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS member_otps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone_number TEXT NOT NULL,
      code TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS member_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token TEXT NOT NULL UNIQUE,
      member_id INTEGER NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (member_id) REFERENCES members(id)
    );
  `);

  if (!columnExists(db, 'petitions', 'phone_number')) {
    db.exec(`ALTER TABLE petitions ADD COLUMN phone_number TEXT`);
  }
  if (!columnExists(db, 'petitions', 'member_comment')) {
    db.exec(`ALTER TABLE petitions ADD COLUMN member_comment TEXT`);
  }
  if (!columnExists(db, 'petitions', 'state')) {
    db.exec(`ALTER TABLE petitions ADD COLUMN state TEXT`);
  }
  if (!columnExists(db, 'petitions', 'body_type')) {
    db.exec(`ALTER TABLE petitions ADD COLUMN body_type TEXT`);
  }
  if (!columnExists(db, 'members', 'state')) {
    db.exec(`ALTER TABLE members ADD COLUMN state TEXT`);
  }
  if (!columnExists(db, 'members', 'body_type')) {
    db.exec(`ALTER TABLE members ADD COLUMN body_type TEXT`);
  }
  if (!columnExists(db, 'members', 'seat')) {
    db.exec(`ALTER TABLE members ADD COLUMN seat TEXT`);
  }

  seedMembers(db);
}

function seedMembers(db: Database.Database) {
  const insert = db.prepare(
    `INSERT INTO members (name, phone_number, state, body_type, seat)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(phone_number) DO UPDATE SET
       name = excluded.name,
       state = excluded.state,
       body_type = excluded.body_type,
       seat = excluded.seat`
  );

  const demoPhone = normalizeSeedPhone(process.env.DEMO_MEMBER_PHONE) ?? '+919999999999';
  const demoName = process.env.DEMO_MEMBER_NAME || 'Ward Councillor (Demo)';

  for (const r of REPRESENTATIVES) {
    const phone = normalizeSeedPhone(r.phone);
    if (!phone) continue;
    const name = phone === demoPhone ? demoName : r.name;
    insert.run(name, phone, r.state, r.bodyType, r.seat);
  }

  // Ensure env demo phone exists even if not in catalog
  insert.run(demoName, demoPhone, 'Kerala', 'Gram Panchayat', 'Demo seat');
}
