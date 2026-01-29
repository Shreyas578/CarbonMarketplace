import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import bcrypt from 'bcryptjs';

import fs from 'fs';

let db: any = null;

export async function getDb() {
  if (db) return db;

  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  db = await open({
    filename: path.join(dataDir, 'database.sqlite'),
    driver: sqlite3.Database,
  });

  // Enable WAL mode for better concurrency in production
  await db.exec('PRAGMA journal_mode = WAL;');

  const hashedPass = await bcrypt.hash('password123', 10);

  // Initialize schema (Safe migrations) - Just ensure basic tables exist if not seeded
  await db.exec(`
    CREATE TABLE IF NOT EXISTS government_admins (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE,
      password TEXT,
      role TEXT DEFAULT 'government'
    );

    CREATE TABLE IF NOT EXISTS government_wallet (
      id INTEGER PRIMARY KEY DEFAULT 1,
      cc_balance REAL DEFAULT 0,
      money_balance REAL DEFAULT 0,
      total_cc_generated REAL DEFAULT 0,
      total_cc_allocated REAL DEFAULT 0,
      total_cc_used REAL DEFAULT 0,
      total_cc_expired REAL DEFAULT 0
    );

    INSERT OR IGNORE INTO government_wallet (id, cc_balance, money_balance) VALUES (1, 0, 0);
  `);

  return db;
}
