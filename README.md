# Kopi Kenangan

Website daftar menu kopi dengan efek scroll tenggelam (gelas kopi yang turun dan berubah warna mengikuti posisi gulir), plus backend kecil untuk menyimpan menu dan pesanan di SQLite.

## Cara menjalankan

Butuh Node.js 22.5 atau lebih baru karena memakai modul `node:sqlite` bawaan.

```bash
npm run init-db   # buat tabel dan isi contoh menu
npm start         # http://localhost:3000
```

Port bisa diganti lewat variabel lingkungan, misalnya `PORT=3100 npm start`.

## Struktur

| File | Isi |
|---|---|
| `server.js` | Server HTTP tanpa framework, penyaji file statis dan router API |
| `src/db.js` | Buka database, jalankan transaksi |
| `src/menu.js` | Baca, cari, tambah menu dan daftar kategori |
| `src/pesanan.js` | Validasi, hitung total, simpan dan lacak pesanan |
| `db/schema.sql` | Tabel `menu`, `pesanan`, `pesanan_item` |
| `db/seed.sql` | Data contoh menu |
| `scripts/init-db.js` | Jalankan `schema.sql` lalu `seed.sql` |
| `public/index.html` | Halaman menu, animasi gulir, keranjang, form pesanan, lacak pesanan |

Database disimpan di `data/kopi.db`, folder `data/` dan isi `.db` sudah masuk `.gitignore`.

Tidak ada build step, tidak ada framework. CSS dan JS ada di dalam `public/index.html`.

## API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/menu` | Daftar menu. Filter `?kategori=kopi` |
| GET | `/api/menu/:id` | Satu menu |
| POST | `/api/menu` | Tambah menu baru, boleh menyertakan `stok` |
| PATCH | `/api/menu/:id/stok` | Set atau tambah stok: `{"stok":12}` atau `{"tambah":10}` |
| GET | `/api/kategori` | Nama kategori beserta jumlah menu |
| POST | `/api/pesanan` | Kirim pesanan, balasannya berisi kode pesanan |
| GET | `/api/pesanan` | Daftar pesanan terbaru, opsional `?status=baru`, sekaligus `ringkasan` per status |
| GET | `/api/pesanan/kode/:kode` | Cari pesanan dari kode, dipakai halaman lacak |
| GET | `/api/pesanan/:id` | Satu pesanan |
| PATCH | `/api/pesanan/:id` | Ubah status: `baru`, `diproses`, `siap`, `selesai`, `batal` |

Contoh kirim pesanan:

```bash
curl -X POST http://localhost:3000/api/pesanan \
  -H 'Content-Type: application/json' \
  -d '{"nama_pemesan":"Rina","meja":"Meja 4","catatan":"tanpa es","items":[{"menu_id":1,"jumlah":2},{"menu_id":7,"jumlah":1}]}'
```

Stok berkurang otomatis sebesar jumlah yang dipesan di dalam transaksi yang sama dengan pembuatan pesanan, dan dikembalikan bila pesanan diubah ke status `batal`. Pesanan ditolak dengan HTTP 409 kalau jumlah yang diminta melebihi stok. Menu dengan stok 0 tampil sebagai habis dan tombolnya mati di halaman depan.

Contoh isi ulang stok:

```bash
curl -X PATCH http://localhost:3000/api/menu/1/stok \
  -H 'Content-Type: application/json' -d '{"tambah":40}'
```

Harga dan total dihitung ulang di server dari tabel `menu`, bukan dari angka yang dikirim browser. Nama menu dan harga satuan disalin ke `pesanan_item` supaya struk lama tidak berubah kalau menu kemudian diganti harga atau dihapus.

## Catatan

`db/seed.sql` berisi data contoh buatan untuk keperluan demo: nama menu, harga, dan komposisi lapisan. Ganti sesuai kedai sebelum dipakai sungguhan. Gambar menu tidak disimpan sebagai file, tiap item digambar sebagai gelas CSS dari data `komposisi` (nama lapisan, warna, porsi).

Belum ada login atau pembatasan akses. Endpoint `POST /api/menu` dan `PATCH /api/pesanan/:id` terbuka, jadi jangan dibuka ke internet tanpa penjaga di depannya.
