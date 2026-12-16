# Aplikasi Web Kasir (POS) — Market Day Sekolah

Aplikasi Point of Sale (POS) berbasis web statis (HTML, CSS, JavaScript murni) dengan backend Google Apps Script dan database Google Sheets. Dirancang khusus untuk acara **Market Day Sekolah** dengan dua pos kasir utama (**Kasir Ikhwan** dan **Kasir Akhwat**) serta satu panel **Admin** untuk pemantauan dan rekap pembagian uang tenant.

---

## 1. Fitur Utama

Aplikasi difokuskan pada tiga kebutuhan inti penyelenggara:
1. **Penginputan Pesanan & Pembayaran yang Cepat**
   - Ketuk produk untuk menambah jumlah pesanan, tombol +/- di keranjang, hitung total & kembalian otomatis, serta tombol uang cepat (Uang Pas, 10rb, 20rb, 50rb, 100rb).
   - **Optimistic UI**: setelah tombol **Bayar** ditekan, layar kasir langsung siap untuk pelanggan berikutnya dan nomor pesanan baru (`IKH-001`, `AKH-001`, dst.) langsung naik sementara data dikirim di latar belakang secara berurutan.
2. **Perhitungan Pesanan Tiap Tenant yang Jelas**
   - Setiap transaksi menyediakan tampilan **Ringkasan Pesanan per Tenant** agar kasir mudah menyebutkan daftar pesanan ke masing-masing stand/tenant.
   - Rekap Admin menghitung **jumlah pesanan unik (distinct `no_pesanan`)**, **jumlah item terjual**, dan **total uang per tenant**.
3. **Pembagian Uang yang Akurat (Per Tenant & Per Kasir)**
   - Memisahkan uang yang dipegang **Kasir Ikhwan** dan **Kasir Akhwat** secara otomatis.
   - Memisahkan uang yang harus dibayarkan ke masing-masing tenant hanya dari transaksi berstatus `aktif`.

---

## 2. Hak Akses & Tabel Peran

| Fitur / Aksi | Kasir Ikhwan (`ikhwan`) | Kasir Akhwat (`akhwat`) | Admin (`admin`) |
| :--- | :---: | :---: | :---: |
| Penyimpanan Token Sesi | `sessionStorage` (tahan refresh) | `sessionStorage` (tahan refresh) | Memori JS (refresh = login ulang) |
| Input Transaksi & Pembayaran | Ya (prefix `IKH-`) | Ya (prefix `AKH-`) | Tidak |
| Lihat Ringkasan Kasir Sendiri | Ya | Ya | Ya (semua kasir) |
| Tambah/Edit/Nonaktifkan Tenant & Produk | Ya (**khusus area Ikhwan**) | Ya (**khusus area Akhwat**) | Ya (**semua area**) |
| Lihat Rekap Keuangan & Salin Rekap WA | Tidak | Tidak | Ya |
| Batalkan Transaksi | Tidak | Tidak | Ya |
| Reset Data Transaksi | Tidak | Tidak | Ya |

> **Catatan Keamanan:**
> - Halaman login cukup menggunakan **satu kolom password**; server secara otomatis mengenali peran (`ikhwan`, `akhwat`, atau `admin`) dari password yang cocok dengan pembanding waktu-konstan.
> - **Tiga password wajib berbeda satu sama lain** di Script Properties. Jika ada dua password yang sama, server menolak login dengan pesan peringatan.
> - Validasi peran dilakukan sepenuhnya di server (`Code.gs`), bukan hanya di browser. Request kasir yang mencoba memanggil aksi Admin atau mengubah tenant area lain akan ditolak oleh server.

---

## 3. Struktur Folder

```text
/index.html        -> Halaman utama (Login, Skeleton, Kasir, Admin)
/css/style.css     -> Gaya antarmuka mobile-first tema terang
/js/config.js      -> Berisi konstanta API_URL ke Web App Apps Script
/js/api.js         -> Pembungkus fetch (POST text/plain, timeout 20 detik) & ping
/js/app.js         -> Manajemen sesi, login/logout, router tampilan, utilitas UI
/js/kasir.js       -> Logika halaman kasir, antrean optimistik, kelola area sendiri
/js/admin.js       -> Logika halaman admin (Rekap, Transaksi, Tenant & Produk)
/Code.gs           -> Backend Google Apps Script (satu file lengkap)
/README.md         -> Dokumentasi lengkap
```

---

## 4. Struktur Google Sheets (4 Tab)

Nama tab dan header baris pertama (dibuat otomatis oleh fungsi `setupSheets` di `Code.gs`):

### Tab `Tenant`
| Kolom | Keterangan | Contoh |
| :--- | :--- | :--- |
| `id` | ID otomatis | `T001` |
| `nama` | Nama stand/tenant | `Kedai Ikhwan Jaya` |
| `area` | `ikhwan` atau `akhwat` | `ikhwan` |
| `status` | `aktif` atau `nonaktif` | `aktif` |

### Tab `Produk`
| Kolom | Keterangan | Contoh |
| :--- | :--- | :--- |
| `id` | ID otomatis | `P001` |
| `id_tenant` | Referensi ke `Tenant.id` | `T001` |
| `nama` | Nama produk | `Es Teh Manis` |
| `harga` | Harga satuan (bilangan bulat Rupiah) | `5000` |
| `status` | `aktif` atau `nonaktif` | `aktif` |

### Tab `Transaksi`
| Kolom | Keterangan | Contoh |
| :--- | :--- | :--- |
| `no_pesanan` | Nomor pesanan unik per kasir | `IKH-001` |
| `waktu` | Timestamp server | `2026-12-16 09:30:12` |
| `kasir` | `ikhwan` atau `akhwat` | `ikhwan` |
| `total` | Total belanja (dihitung ulang server) | `25000` |
| `bayar` | Uang diterima dari pembeli | `50000` |
| `kembalian` | `bayar - total` | `25000` |
| `status` | `aktif` atau `batal` | `aktif` |

### Tab `Detail`
| Kolom | Keterangan | Contoh |
| :--- | :--- | :--- |
| `no_pesanan` | Referensi ke `Transaksi.no_pesanan` | `IKH-001` |
| `id_tenant` | Referensi ke `Tenant.id` | `T001` |
| `id_produk` | Referensi ke `Produk.id` | `P001` |
| `nama_produk` | Salinan nama saat transaksi terjadi | `Es Teh Manis` |
| `harga` | Salinan harga saat transaksi terjadi | `5000` |
| `qty` | Jumlah beli (bilangan bulat > 0) | `2` |
| `subtotal` | `harga * qty` | `10000` |

---

## 5. Arsitektur Singkat Klien-Server

```text
[Browser: HP/Laptop Kasir & Admin]
   │
   ├── Halaman Login terbuka ──(GET ?action=ping)──────────▶ [Apps Script doGet]
   │                                                          (bangunkan server)
   ├── Login / Bayar / Kelola / Rekap
   │   POST Content-Type: text/plain;charset=utf-8
   │   Body JSON: { action, token, payload } ──────────────▶ [Apps Script doPost]
   │                                                          ├── Validasi Token (CacheService)
   │                                                          ├── Validasi Peran & Input
   │                                                          ├── Hitung Ulang Harga di Server
   │                                                          ├── LockService (maks 10 detik)
   │                                                          ├── Cek Idempoten no_pesanan
   │                                                          └── 1x setValues() ──▶ [Google Sheets]
   ◀── Respons JSON { ok: true, data } ────────────────────┘
```

---

## 6. Di Mana Saya Mengisi Apa? & Langkah Setup

### Tabel Ringkasan Lokasi Konfigurasi
| Yang Diatur | Lokasi File / Menu | Keterangan |
| :--- | :--- | :--- |
| `SPREADSHEET_ID`, `NAMA_EVENT`, `KASIR_LIHAT_SEMUA_TENANT`, batas percobaan login | Bagian `KONFIGURASI` di paling atas [`Code.gs`](Code.gs) | Kosongkan `SPREADSHEET_ID` jika script dibuat dari menu *Extensions > Apps Script* di dalam spreadsheet. Isi ID dari URL jika proyek dibuat terpisah di `script.google.com`. |
| Link Web App Apps Script (`API_URL` berakhiran `/exec`) | [`js/config.js`](js/config.js) | **Jangan** tempel link `/exec` di `Code.gs`. Tempel hanya di `js/config.js`. |
| Password Kasir Ikhwan, Kasir Akhwat, & Admin (`PASS_IKHWAN`, `PASS_AKHWAT`, `PASS_ADMIN`) | Editor Apps Script > **Project Settings > Script Properties** | Ketiganya wajib diisi dan **harus berbeda** satu sama lain. |

### A. Setup Backend (`Code.gs`)
Panduan langkah demi langkah yang sangat rinci tersedia di bagian komentar paling atas file [`Code.gs`](Code.gs). Ringkasannya:
1. Buat Google Spreadsheet baru bernama **Market Day POS**.
2. Pilih salah satu cara membuat proyek Apps Script:
   - **Opsi A (terikat spreadsheet)**: Buka **Extensions > Apps Script** dari dalam spreadsheet tersebut, biarkan `SPREADSHEET_ID = ""`.
   - **Opsi B (proyek terpisah)**: Buka `script.google.com` > **New project**, lalu isi `SPREADSHEET_ID` di bagian `KONFIGURASI` pada `Code.gs` dengan ID dari URL spreadsheet Anda.
3. Hapus kode bawaan, tempel seluruh isi `Code.gs`, lalu simpan.
4. Pilih fungsi **`setupSheets`** dan klik **Run** (berikan izin akses jika diminta) untuk membuat 4 tab (`Tenant`, `Produk`, `Transaksi`, `Detail`).
5. Buka **Project Settings > Script Properties**, lalu tambahkan 3 properti password yang **berbeda satu sama lain**:
   - `PASS_IKHWAN`
   - `PASS_AKHWAT`
   - `PASS_ADMIN`
6. Klik **Deploy > New deployment > Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
7. Salin Web App URL (berakhiran `/exec`) dan uji di browser dengan menambahkan `?action=ping`.

### B. Mengisi `js/config.js`
Buka file [`js/config.js`](js/config.js) dan tempel link Web App Anda pada `API_URL`:
```javascript
const API_URL = "https://script.google.com/macros/s/KODE_DEPLOY_ANDA/exec";
```

### C. Cara Mengubah Konfigurasi Acara & Password
- **Mengubah Nama Acara atau Mode Tenant (`NAMA_EVENT`, `KASIR_LIHAT_SEMUA_TENANT`)**:
  Ubah nilai konstanta di blok `KONFIGURASI` pada bagian atas `Code.gs`, simpan, lalu wajib lakukan **Deploy > Manage deployments > ikon pensil (Edit) > Version: New version > Deploy**. URL Web App tetap sama sehingga `js/config.js` tidak perlu diubah.
- **Mengubah Password Login**:
  Password tidak diubah melalui halaman web. Buka editor Apps Script > **Project Settings > Script Properties**, ubah nilai `PASS_IKHWAN`, `PASS_AKHWAT`, atau `PASS_ADMIN` (pastikan ketiganya tetap berbeda), lalu klik **Save script properties** (perubahan password langsung berlaku tanpa perlu redeploy).

### D. Deploy Frontend ke Vercel atau GitHub Pages
Karena aplikasi murni HTML/CSS/JS tanpa build step:
- **GitHub Pages**:
  1. Unggah seluruh file (kecuali `Code.gs` jika tidak ingin dipublikasikan—tidak wajib diupload ke web statis) ke repository GitHub.
  2. Buka **Settings > Pages**, pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.
- **Vercel**:
  1. Hubungkan repository GitHub ke Vercel (atau jalankan `vercel` CLI di folder proyek).
  2. Framework Preset pilih **Other**, Build Command kosongkan, Output Directory `.` (root), lalu klik **Deploy**.

---

## 7. Panduan Pemakaian

### Panduan Kasir (Ikhwan & Akhwat)
1. Buka aplikasi, masukkan password **Kasir Ikhwan** atau **Kasir Akhwat**, lalu klik **Masuk** (sistem otomatis mengenali peran dari password Anda).
2. Di tab **Transaksi**, ketuk produk-produk yang dipesan pembeli (setiap ketukan menambah 1 qty). Gunakan kotak pencarian jika daftar menu panjang.
3. Sesuaikan jumlah di keranjang dengan tombol `+` / `-` atau hapus item bila salah.
4. Masukkan nominal **Uang Diterima** (atau ketuk tombol cepat *Uang Pas*, *10 rb*, *20 rb*, *50 rb*, *100 rb*). Pastikan kembalian tampil hijau dan tombol **Bayar & Catat Pesanan** aktif.
5. Tekan **Bayar & Catat Pesanan**. Layar langsung siap untuk pelanggan berikutnya, dan pesanan masuk ke daftar **Pesanan Terakhir**:
   - Status `Mengirim...` menandakan data sedang dikirim ke Google Sheets.
   - Status `Terkirim ✓` menandakan transaksi sudah aman tercatat di Sheets.
   - Jika muncul status `Gagal`, tekan tombol **Kirim ulang**.
6. Tekan **Lihat Ringkasan** pada pesanan untuk melihat rincian per tenant agar mudah memanggil/menyebutkan pesanan ke masing-masing tenant.
7. Gunakan tab **Kelola Tenant & Produk** bila ada stand baru atau perubahan harga/stok produk di area Anda sendiri.

### Panduan Admin
1. Login dengan password **Admin** (catatan: demi keamanan, token Admin hanya disimpan di memori, jadi refresh halaman mengharuskan login ulang).
2. Tab **Rekap**: pantau total uang masuk, uang di Kasir Ikhwan, uang di Kasir Akhwat, dan tabel uang yang harus dibayarkan ke tiap tenant. Gunakan filter area dan tombol **Salin Rekap** untuk laporan WhatsApp. Tekan **Refresh** di kanan atas untuk menarik data terbaru.
3. Tab **Transaksi**: cari nomor pesanan tertentu, lihat rincian item, **Batalkan** transaksi jika terjadi kesalahan input kasir, atau gunakan bagian **Zona Bahaya** di paling bawah tab ini untuk **Reset Semua Data Transaksi** (konfirmasi dua kali + ketik `RESET`) setelah simulasi selesai sebelum hari-H.
4. Tab **Tenant & Produk**: kelola seluruh tenant dan produk lintas area. Menghapus berarti menonaktifkan (`nonaktif`) agar laporan transaksi sebelumnya tidak rusak.

---

## 8. Panduan Hari-H Acara

### Checklist Sebelum Acara Dimulai
- [ ] Jalankan simulasi transaksi dari kedua HP/laptop kasir, cek di halaman Admin apakah perhitungan cocok, lalu lakukan **Reset Data Transaksi** (ketik `RESET`) agar hitungan hari-H mulai dari `IKH-001` dan `AKH-001`.
- [ ] Pastikan seluruh tenant aktif dan harga produk sudah benar.
- [ ] Pastikan semua perangkat kasir memiliki koneksi internet stabil (disarankan paket data cadangan/hotspot selain Wi-Fi sekolah).
- [ ] Buka halaman login kasir minimal 1 menit sebelum pembukaan agar *cold start* Apps Script sudah terbangun.

### Aturan Penting Saat Acara Berlangsung
- **JANGAN refresh atau menutup tab browser** saat di daftar Pesanan Terakhir masih ada transaksi berstatus **`Mengirim...`** atau **`Gagal`**. Aplikasi juga sudah memasang peringatan otomatis jika tab hendak ditutup saat antrean belum selesai.
- **Jika internet sempat putus**: kasir tetap bisa melayani pembeli beberapa transaksi; transaksi yang gagal terkirim akan berstatus `Gagal`. Begitu internet kembali menyala, cukup tekan tombol **Kirim ulang** satu per satu pada transaksi yang gagal. Server bersifat idempoten sehingga tidak akan terjadi pencatatan ganda.

---

## 9. Daftar API Action (`doPost` & `doGet`)

Semua request POST menggunakan header `Content-Type: text/plain;charset=utf-8` dengan body JSON `{ action, token?, payload }`. Respons selalu berbentuk `{ ok: true, data }` atau `{ ok: false, error }`.

| Action | Metode | Peran | Payload | Data Respons |
| :--- | :---: | :--- | :--- | :--- |
| `ping` | GET/POST | Publik | - | `{ status: "ok", waktu }` |
| `login` | POST | Publik | `{ password }` | `{ token, role, config, tenants, products, ... }` |
| `logout` | POST | Semua | - | `{ loggedOut: true }` |
| `bootstrap` | POST | Kasir | - | `{ role, config, tenants, products, lastOrderNumber, cashierSummary, recentTransactions }` |
| `saveTransaction` | POST | Kasir | `{ no_pesanan, bayar, items: [{ id_produk, qty }] }` | `{ duplicate, transaksi, summary }` |
| `saveTenant` | POST | Kasir/Admin | `{ id?, nama, area, status }` | Data bootstrap sesuai peran |
| `saveProduct` | POST | Kasir/Admin | `{ id?, id_tenant, nama, harga, status }` | Data bootstrap sesuai peran |
| `toggleStatus` | POST | Kasir/Admin | `{ type: "tenant"\|"produk", id, status }` | Data bootstrap sesuai peran |
| `getAdminData` | POST | Admin | - | `{ config, tenants, products, recap, transactions }` |
| `cancelTransaction` | POST | Admin | `{ no_pesanan }` | Data admin terbaru |
| `resetData` | POST | Admin | `{ confirmText: "RESET" }` | Data admin terbaru |

---

## 10. Catatan Keamanan, Batasan, & Troubleshooting

### Catatan Keamanan & Batasan
- **Kuota Apps Script**: Akun Google gratis memiliki batas eksekusi simultan (~30 request bersamaan) dan total waktu eksekusi harian. Karena transaksi dikirim lewat antrean berurutan per kasir dan data master di-cache di `CacheService`, acara skala sekolah (2 kasir) sangat aman dari batas kuota.
- **Delay 1–3 Detik**: Penyimpanan ke Google Sheets secara alami membutuhkan waktu 1–3 detik (lebih lama jika *cold start*). Optimistic UI membuat kasir tidak perlu menunggu jeda ini.
- **Anti Formula Injection**: Input teks yang diawali karakter `=`, `+`, `-`, `@` dibersihkan sebelum ditulis ke Google Sheets.
- **Validasi Harga Server**: Total dan kembalian selalu dihitung ulang di server berdasarkan harga di tab `Produk`.

### Troubleshooting Cepat
- **Error "Gagal menghubungi server" / CORS**: Pastikan Web App di-deploy dengan *Who has access: Anyone* dan URL di `js/config.js` berakhiran `/exec`.
- **Login ditolak sementara**: Batas percobaan login salah global adalah 10 kali per 5 menit (`LOGIN_MAX_ATTEMPTS` dan `LOGIN_WINDOW_SECONDS` di `Code.gs`). Tunggu 5 menit lalu coba lagi dengan password yang benar.
- **Error "Password Ikhwan/Akhwat/Admin tidak boleh sama"**: Buka **Project Settings > Script Properties** di Apps Script, pastikan ketiga password memiliki nilai yang berbeda.
- **Perubahan di `Code.gs` tidak berpengaruh**: Setelah mengedit `Code.gs`, selalu lakukan **Deploy > Manage deployments > ikon pensil > Version: New version > Deploy**.

---

## 11. Checklist Uji Manual

Jalankan pengujian berikut sebelum acara hari-H dimulai:

1. **Perhitungan Total, Kembalian, dan Rekap Tenant**
   - *Contoh uji*: Buat 2 transaksi di Kasir Ikhwan:
     - `IKH-001`: 2x Es Teh Manis (Tenant `T001`, @Rp 5.000 = Rp 10.000) + 1x Dimsum Mentai (Tenant `T002`, @Rp 12.000 = Rp 12.000). Total = **Rp 22.000**, Bayar = **Rp 50.000**, Kembalian = **Rp 28.000**.
     - `IKH-002`: 1x Nasi Bakar Ayam (Tenant `T001`, @Rp 15.000). Total = **Rp 15.000**, Bayar = **Rp 15.000**, Kembalian = **Rp 0**.
   - *Hasil yang diharapkan di Rekap Admin*:
     - Kasir Ikhwan: `2` pesanan, total uang = **Rp 37.000**.
     - Tenant `T001`: `2` pesanan unik (`IKH-001` & `IKH-002`), `3` item terjual, total = **Rp 25.000**.
     - Tenant `T002`: `1` pesanan unik (`IKH-001`), `1` item terjual, total = **Rp 12.000**.
     - Jumlah total seluruh tenant (`Rp 25.000 + Rp 12.000`) sama persis dengan total uang masuk (`Rp 37.000`).

2. **Transaksi Bersamaan dari Dua Kasir**
   - Buka Kasir Ikhwan di perangkat A dan Kasir Akhwat di perangkat B.
   - Tekan **Bayar** pada kedua perangkat dalam waktu hampir bersamaan.
   - Pastikan `IKH-001` dan `AKH-001` keduanya muncul di tab `Transaksi` dan `Detail` di Google Sheets tanpa ada baris yang tertimpa.

3. **Uji Idempoten (Kirim Ulang Tidak Ganda)**
   - Matikan internet sebentar di HP kasir, lakukan 1 transaksi hingga status menjadi `Gagal`.
   - Nyalakan internet lagi, lalu tekan **Kirim ulang** (atau uji kirim payload `no_pesanan` yang sama dua kali ke server).
   - Pastikan status berubah menjadi `Terkirim ✓` dan di tab `Transaksi` hanya terdapat **1 baris** untuk nomor pesanan tersebut.

4. **Pembatalan Transaksi oleh Admin**
   - Di Admin > tab **Transaksi**, klik **Batalkan** pada salah satu transaksi.
   - Cek tab **Rekap**: nominal total uang masuk, kasir terkait, dan tenant terkait berkurang.
   - Cek Google Sheets tab `Transaksi`: baris tetap ada dengan kolom `status` berubah menjadi `batal`.

5. **Isolasi Hak Akses Kasir vs Admin**
   - Coba panggil aksi admin (misalnya `getAdminData` atau `cancelTransaction`) lewat console/DevTools menggunakan token kasir dari `sessionStorage`.
   - Server harus menolak dengan pesan error `"Akses ditolak: Anda tidak memiliki izin untuk melakukan aksi ini."`.
   - Coba edit tenant/produk milik area Akhwat menggunakan token Kasir Ikhwan: server juga harus menolak.

6. **Refresh Halaman Kasir & Admin**
   - Di halaman **Kasir** yang sudah mencatat `IKH-001` dan `IKH-002`, tekan **Refresh (F5)**.
   - Pastikan kasir tetap login (tidak kembali ke halaman login) dan nomor pesanan berikutnya otomatis menjadi `IKH-003`.
   - Di halaman **Admin**, tekan **Refresh (F5)**.
   - Pastikan sesi Admin langsung keluar ke halaman login (karena token Admin hanya disimpan di memori).

7. **Uji Login Satu Password, Anti-Duplikat Password, & Batas Percobaan Gagal**
   - Masukkan masing-masing dari 3 password berbeda pada halaman login dan pastikan masuk ke tampilan yang sesuai (`ikhwan`, `akhwat`, `admin`).
   - Masukkan password salah 10 kali berturut-turut: pada percobaan ke-10/berikutnya harus muncul pesan penguncian sementara selama 5 menit; setelah 5 menit lewat, login dengan password benar harus kembali berhasil.
   - Uji sementara menyamakan dua properti password di Script Properties: login harus mengembalikan pesan `"Password Ikhwan/Akhwat/Admin tidak boleh sama, periksa Script Properties"`.

8. **Uji `SPREADSHEET_ID` Kosong vs Terisi**
   - Uji menjalankan `setupSheets` dan login dengan `SPREADSHEET_ID = ""` (pada script terikat spreadsheet) serta dengan `SPREADSHEET_ID` diisi ID spreadsheet (pada script terpisah). Keduanya harus membaca/menulis 4 tab dengan benar.
