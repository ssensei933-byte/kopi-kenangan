function parseKomposisi(teks) {
  try {
    const data = JSON.parse(teks);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function bentukMenu(baris) {
  return {
    id: baris.id,
    nama: baris.nama,
    slug: baris.slug,
    deskripsi: baris.deskripsi,
    harga: baris.harga,
    kategori: baris.kategori,
    komposisi: parseKomposisi(baris.komposisi),
    urutan: baris.urutan,
    tersedia: baris.tersedia === 1,
    stok: baris.stok,
  };
}

export function daftarMenu(db, { kategori } = {}) {
  const sql = kategori
    ? 'SELECT * FROM menu WHERE kategori = ? ORDER BY urutan, id'
    : 'SELECT * FROM menu ORDER BY urutan, id';
  const baris = kategori ? db.prepare(sql).all(kategori) : db.prepare(sql).all();
  return baris.map(bentukMenu);
}

export function cariMenu(db, id) {
  const baris = db.prepare('SELECT * FROM menu WHERE id = ?').get(id);
  return baris ? bentukMenu(baris) : null;
}

export function daftarKategori(db) {
  return db
    .prepare('SELECT kategori AS nama, COUNT(*) AS jumlah FROM menu GROUP BY kategori ORDER BY MIN(urutan)')
    .all();
}

export function tambahMenu(db, data) {
  const {
    nama,
    slug,
    deskripsi = '',
    harga,
    kategori = 'kopi',
    komposisi = [],
    urutan = 0,
    tersedia = true,
    stok = 0,
  } = data;
  const hasil = db
    .prepare(
      `INSERT INTO menu (nama, slug, deskripsi, harga, kategori, komposisi, urutan, tersedia, stok)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(nama, slug, deskripsi, harga, kategori, JSON.stringify(komposisi), urutan, tersedia ? 1 : 0, stok);
  return cariMenu(db, Number(hasil.lastInsertRowid));
}

export function ubahStok(db, id, nilai) {
  const menu = cariMenu(db, id);
  if (!menu) return null;
  db.prepare('UPDATE menu SET stok = ? WHERE id = ?').run(nilai, id);
  return cariMenu(db, id);
}
