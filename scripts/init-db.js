import { bukaDb, isiDataContoh, pathDb } from '../src/db.js';

const db = bukaDb();
const jumlah = db.prepare('SELECT COUNT(*) AS n FROM menu').get().n;

if (jumlah === 0 || process.argv.includes('--reset')) {
  isiDataContoh(db);
  console.log(`Database dibuat ulang dengan data contoh: ${pathDb}`);
} else {
  console.log(`Tabel siap, ${jumlah} menu sudah ada. Pakai --reset untuk mengisi ulang data contoh.`);
}

db.close();
