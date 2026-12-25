-- Data contoh. Ganti nama, harga, dan komposisi sesuai kedai sebelum dipakai.
-- komposisi: JSON array, urut dari lapisan paling bawah ke paling atas.
DELETE FROM pesanan_item;
DELETE FROM pesanan;
DELETE FROM menu;

INSERT INTO menu (nama, slug, deskripsi, harga, kategori, komposisi, urutan) VALUES
('Es Kopi Susu', 'es-kopi-susu', 'Espresso, susu segar, gula aren cair. Pilihan paling sering dipesan.', 18000, 'kopi',
 '[{"nama":"Gula aren cair","warna":"#6b4423"},{"nama":"Susu segar","warna":"#f2e8d5"},{"nama":"Espresso","warna":"#3b2417"},{"nama":"Es batu","warna":"#cfe3ea"}]', 1),

('Kopi Hitam Tubruk', 'kopi-hitam-tubruk', 'Bubuk kopi seduh langsung di gelas, tanpa gula.', 15000, 'kopi',
 '[{"nama":"Bubuk kopi","warna":"#4a2c18"},{"nama":"Air panas","warna":"#7a5230"}]', 2),

('Americano', 'americano', 'Espresso dua shot dengan air panas, bisa dingin.', 22000, 'kopi',
 '[{"nama":"Air","warna":"#5c3a22"},{"nama":"Espresso dua shot","warna":"#2e1a10"}]', 3),

('Cappuccino', 'cappuccino', 'Espresso, susu steamed, busa tebal di permukaan.', 26000, 'kopi',
 '[{"nama":"Espresso","warna":"#3b2417"},{"nama":"Susu steamed","warna":"#e8d9c0"},{"nama":"Busa susu","warna":"#fbf6ec"}]', 4),

('Kopi Pandan', 'kopi-pandan', 'Kopi susu dengan sirup pandan buatan sendiri.', 24000, 'kopi',
 '[{"nama":"Sirup pandan","warna":"#8aa95f"},{"nama":"Susu segar","warna":"#f2e8d5"},{"nama":"Espresso","warna":"#3b2417"},{"nama":"Es batu","warna":"#cfe3ea"}]', 5),

('Matcha Latte', 'matcha-latte', 'Matcha upacara, susu segar, tanpa kopi.', 27000, 'non-kopi',
 '[{"nama":"Matcha","warna":"#6f8f45"},{"nama":"Susu segar","warna":"#f2e8d5"},{"nama":"Busa susu","warna":"#fbf6ec"}]', 6),

('Cokelat Panas', 'cokelat-panas', 'Cokelat pekat dengan susu, disajikan hangat.', 23000, 'non-kopi',
 '[{"nama":"Cokelat pekat","warna":"#4a2a1a"},{"nama":"Susu hangat","warna":"#e0cbb0"}]', 7),

('Teh Leci Dingin', 'teh-leci-dingin', 'Teh hitam seduh dingin dengan leci dan sedikit madu.', 20000, 'non-kopi',
 '[{"nama":"Madu","warna":"#d8a53c"},{"nama":"Teh hitam","warna":"#7b3f1d"},{"nama":"Leci","warna":"#f7dbe2"},{"nama":"Es batu","warna":"#cfe3ea"}]', 8),

('Roti Bakar Cokelat', 'roti-bakar-cokelat', 'Roti tawar tebal, selai cokelat, mentega asin.', 16000, 'makanan',
 '[{"nama":"Roti tawar","warna":"#d9b382"},{"nama":"Selai cokelat","warna":"#4a2a1a"}]', 9),

('Pisang Goreng Keju', 'pisang-goreng-keju', 'Pisang goreng renyah, taburan keju dan susu kental manis.', 19000, 'makanan',
 '[{"nama":"Pisang goreng","warna":"#c98f3c"},{"nama":"Keju parut","warna":"#f3d98a"},{"nama":"Susu kental manis","warna":"#fbf6ec"}]', 10);
