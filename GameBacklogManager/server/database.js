const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const databaseDir = path.join(__dirname, '..', 'database');
fs.mkdirSync(databaseDir, { recursive: true });
const dbPath = path.join(databaseDir, 'games.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    platform TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Backlog',
    hours_played REAL NOT NULL DEFAULT 0,
    completion_percent INTEGER NOT NULL DEFAULT 0,
    trophies_earned INTEGER NOT NULL DEFAULT 0,
    trophies_total INTEGER NOT NULL DEFAULT 0,
    rating REAL,
    priority INTEGER NOT NULL DEFAULT 3,
    favorite INTEGER NOT NULL DEFAULT 0,
    wishlist INTEGER NOT NULL DEFAULT 0,
    genre TEXT DEFAULT '',
    developer TEXT DEFAULT '',
    release_year INTEGER,
    tags TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    cover_url TEXT DEFAULT '',
    started_at TEXT DEFAULT '',
    completed_at TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const existing = new Set(db.prepare('PRAGMA table_info(games)').all().map(c => c.name));
const migrations = [
  ['completion_percent', 'INTEGER NOT NULL DEFAULT 0'],
  ['priority', 'INTEGER NOT NULL DEFAULT 3'],
  ['favorite', 'INTEGER NOT NULL DEFAULT 0'],
  ['wishlist', 'INTEGER NOT NULL DEFAULT 0'],
  ['genre', "TEXT DEFAULT ''"],
  ['developer', "TEXT DEFAULT ''"],
  ['release_year', 'INTEGER'],
  ['tags', "TEXT DEFAULT ''"],
  ['started_at', "TEXT DEFAULT ''"],
  ['completed_at', "TEXT DEFAULT ''"]
];
for (const [name, type] of migrations) {
  if (!existing.has(name)) db.exec(`ALTER TABLE games ADD COLUMN ${name} ${type}`);
}

module.exports = db;
