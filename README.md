# Aplikasi Web Kasir (POS) — Market Day Sekolah

Aplikasi Point of Sale (POS) berbasis web statis (HTML, CSS, JavaScript murni) dengan backend Google Apps Script dan database Google Sheets. Dirancang sederhana dan cepat untuk acara **Market Day Sekolah**: dua pos kasir utama (**Kasir Ikhwan** dan **Kasir Akhwat**) dan satu panel **Admin** untuk pemantauan dan rekap pembagian uang tenant.

---

## 1. Fitur Utama

1. **Pencatatan Pesanan & Pembayaran Cepat (Optimistic UI)**
   - Ketuk tombol produk untuk menambah ke nota tanpa menggambar ulang daftar produk (manipulasi DOM langsung + *event delegation*).
   - Kolom **Uang diterima** dengan awalan `Rp`, pemformatan ribuan otomatis saat mengetik, tombol kosongkan `×`, serta tombol **Uang pas** + 4 nominal cepat dinamis (kelipatan 5.000/10.000/20.000/50.000/100.000 di atas total).
   - Peringatan non-blokir jika kembalian >= Rp 100.000 untuk mencegah salah ketik nol.
   - Setelah **Bayar**, nota langsung kosong untuk pelanggan berikutnya sementara transaksi dikirim lewat antrean berurutan di latar belakang.
2. **Pemisahan Wilayah Kasir**
   - **Kasir Ikhwan** hanya melihat dan menerima pesanan produk dari tenant area `ikhwan`.
   - **Kasir Akhwat** hanya melihat dan menerima pesanan produk dari tenant area `akhwat`.
   - **Admin** memantau dan mengelola seluruh area.
3. **Hapus Baris & Keamanan Riwayat Transaksi**
   - Di menu Kelola Tenant & Produk, setiap baris hanya punya dua tombol: **Edit** dan **Hapus** (dengan jendela **Urungkan** 5 detik).
   - Menekan **Hapus** benar-benar menghapus baris dari Google Sheets (dari baris paling bawah ke atas di dalam `LockService`).
   - Riwayat transaksi tetap aman karena tab `Detail` menyimpan **salinan teks** `nama_tenant`, `nama_produk`, dan `harga` saat transaksi terjadi.
   - Penghitung ID (`NEXT_TENANT_NO` & `NEXT_PRODUCT_NO` di Script Properties) terus naik dan tidak pernah dipakai ulang atau direset, sehingga ID tenant/produk lama di `Detail` tidak akan bertabrakan dengan item baru.
4. **Pembagian Uang per Kasir & per Tenant**
   - Rekap Admin dibangun dari tab `Detail` dan `Transaksi` berstatus `aktif` (pesanan `batal` tidak dihitung).
   - Jika suatu tenant sudah terhapus dari tab `Tenant` tetapi pernah memiliki penjualan, tenant tersebut tetap muncul di tabel rekap menggunakan `nama_tenant` dari baris `Detail` terbaru disertai label `(dihapus)` agar pembagian uang tidak hilang.

---

## 2. Hak Akses & Tabel Peran

| Fitur / Aksi | Kasir Ikhwan (`ikhwan`) | Kasir Akhwat (`akhwat`) | Admin (`admin`) |
| :--- | :---: | :---: | :---: |
| Penyimpanan Token Sesi | `sessionStorage` (tahan refresh) | `sessionStorage` (tahan refresh) | Memori JS (refresh = login ulang) |
| Input Transaksi & Pembayaran | Ya (`IKH-`, area Ikhwan) | Ya (`AKH-`, area Akhwat) | Tidak |
| Lihat Ringkasan Kasir Sendiri | Ya | Ya | Ya (semua kasir) |
| Tambah / Edit / Hapus Tenant & Produk | Ya (**khusus area Ikhwan**) | Ya (**khusus area Akhwat**) | Ya (**semua area**) |
| Lihat Rekap Keuangan & Salin Rekap WA | Tidak | Tidak | Ya |
| Batalkan Transaksi & Reset Data | Tidak | Tidak | Ya |

---

## 3. Struktur Folder & Google Sheets (4 Tab)

### Struktur Folder
```text
/index.html        -> Halaman utama (Login, Skeleton, Kasir, Admin)
/favicon.svg       -> Ikon aplikasi (monogram "M" + titik kuning)
/css/style.css     -> Gaya antarmuka bernuansa kertas struk (system-ui, satu aksen per peran)
/js/config.js      -> Konstanta API_URL ke Web App Apps Script
/js/api.js         -> Pembungkus fetch (POST text/plain, timeout 20 detik) & ping
/js/app.js         -> Sesi, warna stasiun, modal, toast, tab indicator, MasterSync
/js/kasir.js       -> Halaman kasir, manipulasi DOM langsung, input uang & tombol dinamis
/js/admin.js       -> Halaman admin (Rekap, Transaksi + Reset, Tenant & Produk)
/Code.gs           -> Backend Google Apps Script (satu file lengkap)
/README.md         -> Dokumentasi lengkap
```

### Struktur Google Sheets Baru
Pembacaan dan penulisan di `Code.gs` menggunakan pemetaan nama header (`getColumnMap_`).

1. **`Tenant`**: `id` | `nama` | `area` (`ikhwan`/`akhwat`)
2. **`Produk`**: `id` | `id_tenant` | `nama_tenant` | `nama` | `harga`
   - Kolom `nama_tenant` berisi rumus `=IFERROR(VLOOKUP(B{baris},Tenant!$A:$B,2,FALSE),"(tenant tidak ditemukan)")` agar otomatis mengikuti perubahan nama tenant. Jangan diubah manual.
3. **`Transaksi`**: `no_pesanan` | `waktu` | `kasir` | `total` | `bayar` | `kembalian` | `status` (`aktif`/`batal`)
4. **`Detail`**: `no_pesanan` | `id_tenant` | `nama_tenant` | `id_produk` | `nama_produk` | `harga` | `qty` | `subtotal`
   - Kolom `nama_tenant`, `nama_produk`, dan `harga` disimpan sebagai **teks/angka tetap** (bukan rumus) agar catatan penjualan tidak berubah walau tenant/produk diedit atau dihapus.

---

## 4. Langkah Migrasi & Setup

### Migrasi dari Versi Lama (Wajib Jika Sudah Ada Tab Lama)
1. Buka Google Spreadsheet Anda.
2. **Hapus keempat tab lama** (`Tenant`, `Produk`, `Transaksi`, `Detail`) jika menggunakan struktur kolom versi sebelumnya (atau buat spreadsheet baru).
3. Tempel isi terbaru [`Code.gs`](Code.gs) di **Extensions > Apps Script**, simpan, lalu jalankan fungsi **`setupSheets`**.
4. Lakukan **Deploy > Manage deployments > ikon pensil (Edit) > Version: New version > Deploy**.

### Ringkasan Lokasi Konfigurasi
| Yang Diatur | Lokasi File / Menu | Keterangan |
| :--- | :--- | :--- |
| `SPREADSHEET_ID`, `NAMA_EVENT`, batas percobaan login | Bagian `KONFIGURASI` di atas [`Code.gs`](Code.gs) | Kosongkan `SPREADSHEET_ID` jika script dibuat dari *Extensions > Apps Script* di dalam spreadsheet. |
| Link Web App Apps Script (`API_URL` berakhiran `/exec`) | [`js/config.js`](js/config.js) | Tempel hanya di `js/config.js`. |
| Password (`PASS_IKHWAN`, `PASS_AKHWAT`, `PASS_ADMIN`) | Apps Script > **Project Settings > Script Properties** | Ketiganya wajib diisi dan **harus berbeda** satu sama lain. |
| Penghitung ID (`NEXT_TENANT_NO`, `NEXT_PRODUCT_NO`) | Apps Script > **Project Settings > Script Properties** | Dikelola otomatis oleh server dan tidak pernah diturunkan atau direset. |

### Memperbaiki Rumus Manual
Jika Anda pernah menyisipkan baris produk secara manual langsung di Google Sheets, jalankan fungsi **`perbaikiRumusProduk`** di editor Apps Script (atau jalankan ulang `setupSheets`) untuk mengisi ulang rumus VLOOKUP `nama_tenant`.

---

## 5. Daftar API Action (`doPost` & `doGet`)

Semua request POST memakai `Content-Type: text/plain;charset=utf-8` dengan body JSON `{ action, token?, payload }`.

| Action | Metode | Peran | Payload | Data Respons |
| :--- | :---: | :--- | :--- | :--- |
| `ping` | GET/POST | Publik | - | `{ status: "ok", waktu }` |
| `login` | POST | Publik | `{ password }` | `{ token, role, config, tenants, products, ... }` |
| `logout` | POST | Semua | - | `{ loggedOut: true }` |
| `bootstrap` | POST | Kasir | - | `{ role, config, tenants, products, lastOrderNumber, cashierSummary, recentTransactions }` |
| `saveTransaction` | POST | Kasir | `{ no_pesanan, bayar, items: [{ id_produk, qty }] }` | `{ duplicate, transaksi, summary }` |
| `saveTenant` | POST | Kasir/Admin | `{ id?, nama, area }` | `{ tenant }` |
| `saveProduct` | POST | Kasir/Admin | `{ id?, id_tenant, nama, harga }` | `{ product }` |
| `deleteProduct` | POST | Kasir/Admin | `{ id }` | `{ deletedTenantIds, deletedProductIds }` |
| `deleteTenant` | POST | Kasir/Admin | `{ id, mode: "semua"\|"produk_saja" }` | `{ mode, tenantId, deletedTenantIds, deletedProductIds }` |
| `getAdminData` | POST | Admin | - | `{ config, tenants, products, recap, transactions }` |
| `cancelTransaction` | POST | Admin | `{ no_pesanan }` | Data admin terbaru |
| `resetData` | POST | Admin | `{ confirmText: "RESET" }` | Data admin terbaru |

---

## 6. Checklist Verifikasi Visual Google Sheets

Setelah menjalankan `setupSheets` di editor Apps Script, buka spreadsheet dan periksa poin berikut:
- [ ] Keempat tab (`Tenant`, `Produk`, `Transaksi`, `Detail`) terbuat dengan warna tab hijau (`Tenant`, `Produk`) dan biru tinta (`Transaksi`, `Detail`).
- [ ] Baris 1 pada setiap tab memiliki latar hijau tua `#0F5C4D`, teks putih tebal, tinggi 32px, dan dibekukan (*frozen*).
- [ ] Baris data (sampai baris 1000) berselang-seling putih `#FFFFFF` dan hijau sangat muda `#F1F5F3` dengan border tipis `#D5DDD9`.
- [ ] Kolom `harga`, `total`, `bayar`, `kembalian`, dan `subtotal` berformat `"Rp"#,##0` dan rata kanan; `qty` berformat `0`.
- [ ] Dropdown validasi data muncul di `Tenant.area` (`ikhwan`/`akhwat`), `Transaksi.kasir` (`ikhwan`/`akhwat`), dan `Transaksi.status` (`aktif`/`batal`).
- [ ] Kolom `Produk.nama_tenant` berlatar abu muda dengan teks abu miring, memiliki catatan header, dan terisi otomatis oleh rumus `VLOOKUP`.
- [ ] Mengubah `Transaksi.status` menjadi `batal` otomatis membuat satu baris tersebut berwarna abu dan tercoret.

---

## 7. Checklist Uji Manual Aplikasi

1. **Transaksi Kasir, Kolom Uang Diterima, & Tombol Cepat**
   - Ketuk produk berulang dengan cepat: badge jumlah dan baris nota berubah seketika tanpa daftar menu digambar ulang.
   - Ketik `25250` dan `75000` di **Uang diterima**: terformat `25.250` / `75.000`, kembalian akurat; tempel `"Rp 50.000"` menjadi `50.000`; huruf dan `e` tertolak; tombol `Enter` menjalankan Bayar.
   - Uji tombol cepat: saat total `23.000` tampil `Uang pas`, `25.000`, `30.000`, `40.000`, `50.000`; saat nota kosong semua tombol tidak aktif.
   - Jika kembalian `>= Rp 100.000`, muncul peringatan `"Kembalian besar. Cek lagi nominal uang diterima."`
2. **Isolasi Wilayah Kasir**
   - Kasir Ikhwan hanya melihat tenant/produk area `ikhwan`, Kasir Akhwat hanya area `akhwat`. Request manual berisi produk area lain ditolak oleh server.
3. **Hapus Permanen, Urungkan 5 Detik, & Rekap Tenant Terhapus**
   - Klik **Hapus** produk atau tenant lalu klik **Urungkan** dalam 5 detik: item kembali tanpa request ke server.
   - Hapus produk/tenant yang sudah pernah dipesan dan biarkan 5 detik: baris hilang dari tab `Produk`/`Tenant`, `Detail` tetap utuh, transaksi baru untuk produk tersebut ditolak dengan toast `"Produk sudah dihapus. Muat ulang daftar produk."` (daftar produk dimuat ulang otomatis), dan rekap Admin tetap menampilkan tenant itu dengan label `(dihapus)` dan nominal uang yang tepat.
   - Buat tenant/produk baru setelah menghapus item dengan ID tertinggi (dan setelah `resetData`): ID baru tetap lanjut naik dan tidak pernah memakai ulang ID lama.
4. **Tampilan 360px & Keyboard**
   - Pada lebar `360px`, tidak ada scroll horizontal, bilah bawah menampilkan total dan tombol **Bayar** untuk menggulir ke nota, tab indicator selalu berada di tab aktif, modal dapat ditutup lewat `ESC` dan klik luar, dan `prefers-reduced-motion` menghentikan animasi.
