import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = join(dirname(fileURLToPath(import.meta.url)), '..');
export const pathDb = process.env.KOPI_DB ?? join(akar, 'data', 'kopi.db');
const pathSkema = join(akar, 'db', 'schema.sql');
const pathSeed = join(akar, 'db', 'seed.sql');

export function bukaDb() {
  mkdirSync(dirname(pathDb), { recursive: true });
  const db = new DatabaseSync(pathDb);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(readFileSync(pathSkema, 'utf8'));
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
