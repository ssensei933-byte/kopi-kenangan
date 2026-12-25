import { randomInt } from 'node:crypto';
import { cariMenu } from './menu.js';
import { jalankanDalamTransaksi } from './db.js';

export class GalatPesanan extends Error {
  constructor(pesan, status = 400, detail = {}) {
    super(pesan);
    this.status = status;
    this.detail = detail;
  }
}

const STATUS_SAH = ['baru', 'diproses', 'siap', 'selesai', 'batal'];

function buatKode() {
  const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let kode = '';
  for (let i = 0; i < 4; i++) kode += huruf[randomInt(huruf.length)];
  return `${kode}-${randomInt(100, 1000)}`;
}

function normalisasiItem(daftar) {
  if (!Array.isArray(daftar) || daftar.length === 0) {
    throw new GalatPesanan('Pesanan harus berisi minimal satu item.');
  }
  if (daftar.length > 40) {
    throw new GalatPesanan('Terlalu banyak item dalam satu pesanan.');
  }
  const gabung = new Map();
  for (const item of daftar) {
    const menuId = Number(item?.menu_id);
    const jumlah = Number(item?.jumlah);
    if (!Number.isInteger(menuId) || menuId <= 0) {
      throw new GalatPesanan('menu_id tidak valid.');
    }
    if (!Number.isInteger(jumlah) || jumlah <= 0 || jumlah > 50) {
      throw new GalatPesanan('Jumlah harus bilangan bulat 1 sampai 50.');
    }
    gabung.set(menuId, (gabung.get(menuId) ?? 0) + jumlah);
  }
  return [...gabung.entries()].map(([menuId, jumlah]) => ({ menuId, jumlah }));
}

export function buatPesanan(db, data) {
  const namaPemesan = String(data?.nama_pemesan ?? '').trim();
  const meja = String(data?.meja ?? '').trim();
  const catatan = String(data?.catatan ?? '').trim();

  if (namaPemesan.length < 2) {
    throw new GalatPesanan('Nama pemesan minimal 2 karakter.');
  }
  if (namaPemesan.length > 60) {
    throw new GalatPesanan('Nama pemesan maksimal 60 karakter.');
  }
  if (meja.length > 20) throw new GalatPesanan('Nomor meja maksimal 20 karakter.');
  if (catatan.length > 300) throw new GalatPesanan('Catatan maksimal 300 karakter.');

  const item = normalisasiItem(data?.items);

  return jalankanDalamTransaksi(db, () => {
    const rincian = [];
    let total = 0;

    for (const { menuId, jumlah } of item) {
      const menu = cariMenu(db, menuId);
      if (!menu) {
        throw new GalatPesanan(`Menu dengan id ${menuId} tidak ditemukan.`, 404, { menu_id: menuId });
      }
      if (!menu.tersedia) {
        throw new GalatPesanan(`${menu.nama} sedang tidak tersedia.`, 409, { menu_id: menuId });
      }
      if (menu.stok < jumlah) {
        throw new GalatPesanan(
          menu.stok === 0
            ? `${menu.nama} sedang habis.`
            : `Stok ${menu.nama} tinggal ${menu.stok}.`,
          409,
          { menu_id: menuId, stok: menu.stok }
        );
      }
      const subtotal = menu.harga * jumlah;
      total += subtotal;
      rincian.push({ menu_id: menu.id, nama_menu: menu.nama, harga_satuan: menu.harga, jumlah, subtotal });
    }

    let kode = buatKode();
    const adaKode = db.prepare('SELECT 1 FROM pesanan WHERE kode = ?');
    for (let coba = 0; coba < 5 && adaKode.get(kode); coba++) kode = buatKode();

    const hasil = db
      .prepare('INSERT INTO pesanan (kode, nama_pemesan, meja, catatan, total) VALUES (?, ?, ?, ?, ?)')
      .run(kode, namaPemesan, meja, catatan, total);
    const pesananId = Number(hasil.lastInsertRowid);

    const sisip = db.prepare(
      'INSERT INTO pesanan_item (pesanan_id, menu_id, nama_menu, harga_satuan, jumlah, subtotal) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const kurangi = db.prepare('UPDATE menu SET stok = stok - ? WHERE id = ?');
    for (const r of rincian) {
      sisip.run(pesananId, r.menu_id, r.nama_menu, r.harga_satuan, r.jumlah, r.subtotal);
      kurangi.run(r.jumlah, r.menu_id);
    }

    return ambilPesanan(db, pesananId);
  });
}

export function ambilPesanan(db, id) {
  const pesanan = db.prepare('SELECT * FROM pesanan WHERE id = ?').get(id);
  if (!pesanan) return null;
  const items = db
    .prepare('SELECT menu_id, nama_menu, harga_satuan, jumlah, subtotal FROM pesanan_item WHERE pesanan_id = ? ORDER BY id')
    .all(id);
  return { ...pesanan, items };
}

export function ambilPesananByKode(db, kode) {
  const baris = db.prepare('SELECT id FROM pesanan WHERE kode = ?').get(String(kode).toUpperCase());
  return baris ? ambilPesanan(db, baris.id) : null;
}

export function daftarPesanan(db, { status, batas = 30 } = {}) {
  const n = Math.min(Math.max(Number(batas) || 30, 1), 100);
  const baris = status
    ? db.prepare('SELECT * FROM pesanan WHERE status = ? ORDER BY id DESC LIMIT ?').all(status, n)
    : db.prepare('SELECT * FROM pesanan ORDER BY id DESC LIMIT ?').all(n);
  return baris.map((p) => ambilPesanan(db, p.id));
}

export function ubahStatusPesanan(db, id, status) {
  if (!STATUS_SAH.includes(status)) {
    throw new GalatPesanan(`Status harus salah satu dari: ${STATUS_SAH.join(', ')}.`);
  }
  const lama = db.prepare('SELECT status FROM pesanan WHERE id = ?').get(id);
  if (!lama) throw new GalatPesanan('Pesanan tidak ditemukan.', 404);

  return jalankanDalamTransaksi(db, () => {
    db.prepare("UPDATE pesanan SET status = ?, diubah_pada = datetime('now') WHERE id = ?").run(status, id);

    // stok dikembalikan hanya saat pesanan berpindah ke batal, dan dikurangi
    // lagi kalau pesanan batal dibuka kembali, supaya stok tidak dihitung dua kali
    if (status === 'batal' && lama.status !== 'batal') {
      db.prepare(
        `UPDATE menu SET stok = stok + (
           SELECT COALESCE(SUM(jumlah), 0) FROM pesanan_item WHERE pesanan_id = ? AND menu_id = menu.id
         ) WHERE id IN (SELECT menu_id FROM pesanan_item WHERE pesanan_id = ?)`
      ).run(id, id);
    } else if (lama.status === 'batal' && status !== 'batal') {
      db.prepare(
        `UPDATE menu SET stok = stok - (
           SELECT COALESCE(SUM(jumlah), 0) FROM pesanan_item WHERE pesanan_id = ? AND menu_id = menu.id
         ) WHERE id IN (SELECT menu_id FROM pesanan_item WHERE pesanan_id = ?)`
      ).run(id, id);
    }

    return ambilPesanan(db, id);
  });
}

export function ringkasanPesanan(db) {
  return db
    .prepare(
      `SELECT status, COUNT(*) AS jumlah, COALESCE(SUM(total), 0) AS nilai
       FROM pesanan GROUP BY status ORDER BY status`
    )
    .all();
}
