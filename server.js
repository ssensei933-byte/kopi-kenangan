import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bukaDb } from './src/db.js';
import { daftarMenu, daftarKategori, cariMenu, tambahMenu, ubahStok } from './src/menu.js';
import {
  GalatPesanan,
  buatPesanan,
  ambilPesananByKode,
  ambilPesanan,
  daftarPesanan,
  ubahStatusPesanan,
  ringkasanPesanan,
} from './src/pesanan.js';

const akar = dirname(fileURLToPath(import.meta.url));
const folderPublik = join(akar, 'public');
const PORT = Number(process.env.PORT ?? 3000);
const BATAS_BODY = 64 * 1024;

const TIPE = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const db = bukaDb();

function kirimJson(res, status, data) {
  const isi = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(isi),
    'Cache-Control': 'no-store',
  });
  res.end(isi);
}

async function bacaBody(req) {
  const potongan = [];
  let total = 0;
  for await (const bagian of req) {
    total += bagian.length;
    if (total > BATAS_BODY) throw new GalatPesanan('Body terlalu besar.', 413);
    potongan.push(bagian);
  }
  if (total === 0) return {};
  try {
    return JSON.parse(Buffer.concat(potongan).toString('utf8'));
  } catch {
    throw new GalatPesanan('Body bukan JSON yang valid.');
  }
}

async function sajikanBerkas(res, pathRelatif) {
  const aman = normalize(pathRelatif).replace(/^(\.\.[/\\])+/, '');
  const path = join(folderPublik, aman);
  if (!path.startsWith(folderPublik)) {
    res.writeHead(403).end('Terlarang');
    return;
  }
  try {
    const info = await stat(path);
    if (!info.isFile()) throw new Error('bukan berkas');
    const isi = await readFile(path);
    res.writeHead(200, {
      'Content-Type': TIPE[extname(path).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': isi.length,
      'Cache-Control': pathRelatif === '' || pathRelatif.endsWith('.html') ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(isi);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Tidak ditemukan');
  }
}

async function tanganiApi(req, res, url) {
  const { pathname } = url;
  const metode = req.method ?? 'GET';

  if (pathname === '/api/menu' && metode === 'GET') {
    const kategori = url.searchParams.get('kategori') ?? undefined;
    return kirimJson(res, 200, { menu: daftarMenu(db, { kategori }) });
  }

  if (pathname === '/api/menu' && metode === 'POST') {
    const body = await bacaBody(req);
    const wajib = ['nama', 'slug', 'harga'];
    for (const kunci of wajib) {
      if (body[kunci] === undefined || body[kunci] === '') {
        throw new GalatPesanan(`Kolom ${kunci} wajib diisi.`);
      }
    }
    if (!Number.isInteger(Number(body.harga)) || Number(body.harga) < 0) {
      throw new GalatPesanan('Harga harus bilangan bulat tidak negatif.');
    }
    if (body.stok !== undefined && (!Number.isInteger(Number(body.stok)) || Number(body.stok) < 0)) {
      throw new GalatPesanan('Stok harus bilangan bulat tidak negatif.');
    }
    try {
      const menu = tambahMenu(db, {
        ...body,
        harga: Number(body.harga),
        stok: body.stok === undefined ? 0 : Number(body.stok),
      });
      return kirimJson(res, 201, { menu });
    } catch (err) {
      if (String(err?.message ?? '').includes('UNIQUE')) {
        throw new GalatPesanan('Slug sudah dipakai menu lain.', 409);
      }
      throw err;
    }
  }

  const cocokMenu = pathname.match(/^\/api\/menu\/(\d+)$/);
  if (cocokMenu && metode === 'GET') {
    const menu = cariMenu(db, Number(cocokMenu[1]));
    if (!menu) return kirimJson(res, 404, { galat: 'Menu tidak ditemukan.' });
    return kirimJson(res, 200, { menu });
  }

  // PATCH /api/menu/:id/stok  body: { "stok": 12 }  atau  { "tambah": -1 }
  const cocokStok = pathname.match(/^\/api\/menu\/(\d+)\/stok$/);
  if (cocokStok && metode === 'PATCH') {
    const id = Number(cocokStok[1]);
    const menu = cariMenu(db, id);
    if (!menu) return kirimJson(res, 404, { galat: 'Menu tidak ditemukan.' });

    const body = await bacaBody(req);
    let baru;
    if (body.stok !== undefined) {
      baru = Number(body.stok);
      if (!Number.isInteger(baru) || baru < 0) {
        throw new GalatPesanan('Stok harus bilangan bulat 0 atau lebih.');
      }
    } else if (body.tambah !== undefined) {
      const tambah = Number(body.tambah);
      if (!Number.isInteger(tambah)) throw new GalatPesanan('tambah harus bilangan bulat.');
      baru = menu.stok + tambah;
      if (baru < 0) throw new GalatPesanan(`Stok tidak boleh minus, sisa sekarang ${menu.stok}.`, 409);
    } else {
      throw new GalatPesanan('Kirim {"stok": angka} untuk menetapkan, atau {"tambah": angka} untuk menambah.');
    }
    return kirimJson(res, 200, { menu: ubahStok(db, id, baru) });
  }

  if (pathname === '/api/kategori' && metode === 'GET') {
    return kirimJson(res, 200, { kategori: daftarKategori(db) });
  }

  if (pathname === '/api/pesanan' && metode === 'POST') {
    const body = await bacaBody(req);
    const pesanan = buatPesanan(db, body);
    return kirimJson(res, 201, { pesanan });
  }

  if (pathname === '/api/pesanan' && metode === 'GET') {
    const status = url.searchParams.get('status') ?? undefined;
    const batas = url.searchParams.get('batas') ?? 30;
    return kirimJson(res, 200, { pesanan: daftarPesanan(db, { status, batas }), ringkasan: ringkasanPesanan(db) });
  }

  const cocokKode = pathname.match(/^\/api\/pesanan\/kode\/([A-Za-z0-9-]+)$/);
  if (cocokKode && metode === 'GET') {
    const pesanan = ambilPesananByKode(db, cocokKode[1]);
    if (!pesanan) return kirimJson(res, 404, { galat: 'Kode pesanan tidak ditemukan.' });
    return kirimJson(res, 200, { pesanan });
  }

  const cocokId = pathname.match(/^\/api\/pesanan\/(\d+)$/);
  if (cocokId && metode === 'GET') {
    const pesanan = ambilPesanan(db, Number(cocokId[1]));
    if (!pesanan) return kirimJson(res, 404, { galat: 'Pesanan tidak ditemukan.' });
    return kirimJson(res, 200, { pesanan });
  }

  if (cocokId && metode === 'PATCH') {
    const body = await bacaBody(req);
    const pesanan = ubahStatusPesanan(db, Number(cocokId[1]), String(body.status ?? ''));
    return kirimJson(res, 200, { pesanan });
  }

  return kirimJson(res, 404, { galat: 'Endpoint tidak ditemukan.' });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      await tanganiApi(req, res, url);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const pathRelatif = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
    await sajikanBerkas(res, pathRelatif);
  } catch (err) {
    if (err instanceof GalatPesanan) {
      kirimJson(res, err.status, { galat: err.message, ...err.detail });
      return;
    }
    console.error(err);
    kirimJson(res, 500, { galat: 'Terjadi kesalahan di server.' });
  }
});

server.listen(PORT, () => {
  console.log(`Kopi Kenangan jalan di http://localhost:${PORT}`);
});
