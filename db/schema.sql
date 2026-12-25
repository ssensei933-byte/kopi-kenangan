PRAGMA foreign_keys = ON;

-- komposisi disimpan sebagai JSON array, urut dari lapisan paling bawah
-- stok 0 berarti habis; tersedia 0 berarti menu dinonaktifkan manual
CREATE TABLE IF NOT EXISTS menu (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nama       TEXT    NOT NULL,
  slug       TEXT    NOT NULL UNIQUE,
  deskripsi  TEXT    NOT NULL DEFAULT '',
  harga      INTEGER NOT NULL CHECK (harga >= 0),
  kategori   TEXT    NOT NULL DEFAULT 'kopi',
  komposisi  TEXT    NOT NULL DEFAULT '[]',
  urutan     INTEGER NOT NULL DEFAULT 0,
  tersedia   INTEGER NOT NULL DEFAULT 1 CHECK (tersedia IN (0, 1)),
  stok       INTEGER NOT NULL DEFAULT 0 CHECK (stok >= 0),
  dibuat_pada TEXT   NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pesanan (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  kode          TEXT    NOT NULL UNIQUE,
  nama_pemesan  TEXT    NOT NULL,
  meja          TEXT    NOT NULL DEFAULT '',
  catatan       TEXT    NOT NULL DEFAULT '',
  total         INTEGER NOT NULL CHECK (total >= 0),
  status        TEXT    NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'diproses', 'siap', 'selesai', 'batal')),
  dibuat_pada   TEXT    NOT NULL DEFAULT (datetime('now')),
  diubah_pada   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pesanan_item (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  pesanan_id   INTEGER NOT NULL REFERENCES pesanan(id) ON DELETE CASCADE,
  menu_id      INTEGER NOT NULL REFERENCES menu(id),
  nama_menu    TEXT    NOT NULL,
  harga_satuan INTEGER NOT NULL CHECK (harga_satuan >= 0),
  jumlah       INTEGER NOT NULL CHECK (jumlah > 0),
  subtotal     INTEGER NOT NULL CHECK (subtotal >= 0)
);

CREATE INDEX IF NOT EXISTS idx_pesanan_dibuat ON pesanan (dibuat_pada DESC);
CREATE INDEX IF NOT EXISTS idx_item_pesanan ON pesanan_item (pesanan_id);
CREATE INDEX IF NOT EXISTS idx_menu_urutan ON menu (urutan, id);
