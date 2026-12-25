import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = join(dirname(fileURLToPath(import.meta.url)), '..');
export const pathDb = process.env.KOPI_DB ?? join(akar, 'data', 'kopi.db');
const pathSkema = join(akar, 'db', 'schema.sql');
const pathSeed = join(akar, 'db', 'seed.sql');

function pastikanKolomStok(db) {
  const kolom = db.prepare('PRAGMA table_info(menu)').all().map((k) => k.name);
  if (kolom.includes('stok')) return;
  // database dari versi sebelum ada stok: kolom ditambah dengan nilai 0 supaya
  // menu tidak bisa dipesan sebelum stoknya diisi, bukan ditebak angkanya
  db.exec('ALTER TABLE menu ADD COLUMN stok INTEGER NOT NULL DEFAULT 0 CHECK (stok >= 0)');
}

export function bukaDb() {
  mkdirSync(dirname(pathDb), { recursive: true });
  const db = new DatabaseSync(pathDb);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(readFileSync(pathSkema, 'utf8'));
  pastikanKolomStok(db);
  return db;
}

export function isiDataContoh(db) {
  db.exec(readFileSync(pathSeed, 'utf8'));
}

export function jalankanDalamTransaksi(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const hasil = fn();
    db.exec('COMMIT');
    return hasil;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
