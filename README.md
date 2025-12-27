# Toko Ibu Tri - Sistem POS Kelontong

Website Point of Sale modern untuk toko kelontong dengan fitur lengkap manajemen produk, transaksi, dan struk digital.

## 🚀 Fitur Utama

- **Dashboard** - Ringkasan penjualan, stok menipis, grafik penjualan
- **Kasir (POS)** - Interface kasir dengan keranjang belanja real-time
- **Manajemen Produk** - CRUD produk dengan kategori dan tracking stok
- **Riwayat Transaksi** - Daftar transaksi dengan filter tanggal
- **Struk Digital** - Download PNG, kirim via WhatsApp, atau cetak

## 📋 Persyaratan

- PHP 7.4 atau lebih baru
- MySQL 5.7 atau lebih baru
- Apache dengan mod_rewrite (atau PHP built-in server)

## ⚙️ Instalasi

### 1. Setup Database

```bash
# Buat database dan import schema
mysql -u root -p < database.sql
```

Atau import manual melalui phpMyAdmin:
1. Buat database baru bernama `toko_ibu_tri`
2. Import file `database.sql`

### 2. Konfigurasi Database

Edit file `config/database.php` sesuai kredensial MySQL Anda:

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'toko_ibu_tri');
define('DB_USER', 'root');
define('DB_PASS', '');
```

### 3. Jalankan Server

**Menggunakan XAMPP/Laragon:**
- Letakkan folder project di `htdocs` atau `www`
- Akses via `http://localhost/TokoIbuTri`

**Menggunakan PHP Built-in Server:**
```bash
cd TokoIbuTri
php -S localhost:8000
```
Akses via `http://localhost:8000`

## 📁 Struktur Folder

```
TokoIbuTri/
├── index.html          # Entry point SPA
├── database.sql        # Schema database MySQL
├── .htaccess          # Apache URL rewriting
├── README.md          # Dokumentasi
├── config/
│   ├── database.php   # Koneksi database
│   └── helpers.php    # Helper functions
├── api/
│   ├── categories.php # API kategori
│   ├── products.php   # API produk
│   ├── transactions.php # API transaksi
│   ├── dashboard.php  # API dashboard
│   └── settings.php   # API pengaturan
└── assets/
    ├── css/
    │   └── style.css  # Stylesheet utama
    └── js/
        └── app.js     # JavaScript aplikasi
```

## 🎨 Color Palette

Website menggunakan color palette yang accessible dan nyaman di mata:

| Warna | Kode | Penggunaan |
|-------|------|------------|
| Teal | #0D9488 | Warna utama |
| Orange | #F59E0B | Aksen |
| Gray | #1E293B | Text |
| Light | #F8FAFC | Background |

## 🔐 Login Default

- **Username:** admin
- **Password:** admin123

## 📱 Responsive

Website fully responsive untuk:
- Desktop (1920px, 1366px)
- Tablet (768px)
- Mobile (375px)

## 📜 License

© 2024 Toko Ibu Tri. All rights reserved.
