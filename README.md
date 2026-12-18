# Aplikasi Web Kasir (POS) — Market Day Sekolah

Aplikasi Point of Sale (POS) berbasis web statis (HTML, CSS, JavaScript murni) dengan backend Google Apps Script dan database Google Sheets. Dirancang sederhana dan cepat untuk acara **Market Day Sekolah**: dua pos kasir utama (**Kasir 1** dan **Kasir 2**) dan satu panel **Admin** untuk pemantauan dan rekap pembagian uang tenant.

---

## 1. Fitur Utama

1. **Pencatatan Pesanan & Pembayaran Cepat (Tunai / QRIS, Optimistic UI)**
   - Ketuk tombol produk untuk menambah ke nota tanpa menggambar ulang daftar produk (manipulasi DOM langsung + *event delegation*).
   - **Metode Tunai** (default): kolom **Uang diterima** dengan awalan `Rp`, pemformatan ribuan otomatis saat mengetik, tombol kosongkan `×`, tombol **Uang pas** + 4 nominal cepat dinamis, serta peringatan non-blokir jika kembalian >= Rp 100.000.
   - **Metode QRIS (satu rekening bersama)**: otomatis menetapkan `bayar = total` dan `kembalian = 0`. Kedua kasir menampilkan modal QRIS tunggal lewat **Tampilkan QRIS** (secara default memakai `img/qris.jpg`, gambar tampil utuh tanpa terpotong beserta nominal `Total Rp X`) serta menambahkan foto bukti melalui dua pilihan yang sama bobotnya: **Ambil foto** (langsung membuka kamera belakang dengan `capture="environment"`) atau **Dari galeri** (memilih file gambar yang sudah tersimpan tanpa atribut `capture`). Kedua sumber otomatis dikonversi dan dikompres di browser ke JPEG sisi terpanjang maks 1280px kualitas 0.7 (target 100–300 KB). Foto dari galeri seperti JPG, PNG, atau WEBP (serta HEIC pada browser/perangkat yang mendukung dekode gambar) akan diubah menjadi JPEG saat kompresi; jika browser gagal membaca format gambar (misalnya HEIC yang tidak didukung), aplikasi menampilkan pesan penolakan yang jelas tanpa menyimpan foto. Setelah foto terpilih, tersedia tombol **Ganti foto** (membuka kembali dua tombol sumber foto di bawah pratinjau) dan **Hapus**. Data foto sementara hanya disimpan di memori JS (tidak di `localStorage` atau `sessionStorage`).
   - Setelah **Bayar**, nota langsung kosong untuk pelanggan berikutnya. Transaksi dikirim lebih dulu lewat antrean berurutan, lalu foto bukti diunggah ke Google Drive (`uploadBukti`) pada antrean yang sama setelah transaksi terkirim.
   - **Batasan Penting**: aplikasi ini hanya **mencatat** metode pembayaran QRIS dan menyimpan foto bukti yang diambil kasir; aplikasi **tidak terhubung ke gateway pembayaran** dan **tidak memverifikasi otomatis** apakah dana benar-benar sudah masuk di mutasi rekening/QRIS.
2. **Tab Riwayat Transaksi Kasir (Lihat, Edit, Hapus = Batal)**
   - Setiap kasir memiliki tab **Riwayat** untuk melihat seluruh transaksi miliknya sendiri (Kasir 1 hanya melihat `K1-`, Kasir 2 hanya melihat `K2-`), dilengkapi pencarian nomor pesanan dan filter **Semua / Aktif / Batal**.
   - **Edit transaksi**: hanya untuk pesanan berstatus `aktif` milik kasir tersebut. Item yang sudah ada pada transaksi mempertahankan snapshot harga dan nama lama dari `Detail` (produk yang sudah dihapus dari master boleh dikurangi/dibuang, tetapi tidak boleh ditambah qty-nya); item baru memakai harga terkini server dari tenant mana pun (`ikhwan` atau `akhwat`). Metode pembayaran (`tunai`/`qris`) tidak dapat diubah.
   - **Hapus & Kembalikan transaksi**: kasir hanya boleh menghapus (membatalkan) pesanan miliknya sendiri. Menghapus mengubah status menjadi `batal` tanpa menghilangkan baris Sheet atau foto Drive. **Hanya Admin** yang dapat mengembalikan transaksi berstatus `batal` kembali menjadi `aktif` (`restoreTransaction`), sehingga pesanan dihitung lagi di rekap dan dapat diedit kembali oleh kasir.
   - **Hapus permanen (dua langkah, khusus Admin)**: pesanan harus berstatus `batal` terlebih dahulu sebelum dapat dihapus permanen satu per satu (`deleteTransaction`) atau massal lewat filter Dibatalkan (`deleteCancelledTransactions` + ketik `"HAPUS"`). Penghapusan permanen membuang baris dari tab `Transaksi` & `Detail`, memindahkan foto bukti di Google Drive ke **Sampah** (`setTrashed(true)`), serta mencatat jejaknya ke tab **`Log`**.
   - **Penomoran pesanan tidak dipakai ulang**: nomor urut pesanan per kasir disimpan di Script Properties (`LAST_ORDER_K1` dan `LAST_ORDER_K2`) sehingga penghapusan permanen tidak memundurkan nomor pesanan berikutnya (baru mulai dari `001` lagi setelah `resetData`).
   - **Format catatan riwayat (`diubah`)**: setiap aksi edit, batal, atau pengembalian **ditambahkan di belakang** isi lama dengan pemisah `" ; "` (maksimal 500 karakter, membuang entri tertua bila melebihi), berformat `{yyyy-MM-dd HH:mm:ss} | {aksi} oleh {peran}` (`aksi`: `diedit`, `batal`, `dikembalikan`, `peran`: `kasir1`/`kasir2`/`admin`).
   - Edit dan Hapus berjalan dengan *Optimistic UI* lewat antrean berurutan dan otomatis memperbarui ringkasan kasir serta rekap Admin.
3. **Semua Tenant di Kedua Kasir, Status Habis, & Sinkronisasi Menu**
   - **Kasir 1** dan **Kasir 2** sama-sama menampilkan dan melayani produk dari seluruh tenant (**area `ikhwan` maupun `akhwat`**), diurutkan berdasarkan ID tenant terkecil ke terbesar (`T001`, `T002`, ..., `T010` secara numerik) dengan label kecil area pada judul tenant.
   - Kedua kasir maupun **Admin** dapat menambah, mengedit, menghapus, serta mengubah ketersediaan produk (**Habis** / **Tersedia**) pada tab **Kelola tenant & produk** dengan filter **Semua | Ikhwan | Akhwat**.
   - Produk berstatus **Habis** tetap terlihat di menu kasir dalam kondisi redup (nonaktif) berlabel `HABIS` dan tidak dapat ditambahkan ke keranjang.
   - Aplikasi kasir dan admin melakukan polling ringan (`getMaster`) setiap 20 detik saat tab browser aktif (berhenti sementara saat tab/layar tidak aktif) untuk menyinkronkan perubahan menu dan status habis antar perangkat tanpa menghapus keranjang yang sedang berjalan.
   - Atribut area (`ikhwan` / `akhwat`) tetap melekat pada data **Tenant** untuk keperluan pengelompokan dan filter rekap panitia.
4. **Hapus Baris Master & Keamanan Riwayat Transaksi**
   - Di menu Kelola Tenant & Produk, setiap baris hanya punya dua tombol: **Edit** dan **Hapus** (dengan jendela **Urungkan** 5 detik).
   - Menekan **Hapus** benar-benar menghapus baris dari Google Sheets (dari baris paling bawah ke atas di dalam `LockService`).
   - Riwayat transaksi tetap aman karena tab `Detail` menyimpan **salinan teks** `nama_tenant`, `nama_produk`, dan `harga` saat transaksi terjadi.
   - Penghitung ID (`NEXT_TENANT_NO` & `NEXT_PRODUCT_NO` di Script Properties) terus naik dan tidak pernah dipakai ulang atau direset, sehingga ID tenant/produk lama di `Detail` tidak akan bertabrakan dengan item baru.
5. **Pembagian Uang per Kasir (Tunai vs QRIS) & per Tenant**
   - Header Kasir memisahkan **Uang di kasir** (hanya transaksi **Tunai** aktif) dan **QRIS** (transaksi QRIS aktif), dengan tampilan netral abu grafit dan judul jelas **Kasir 1** / **Kasir 2**.
   - Rekap Admin memecah pemasukan **Kasir 1**, **Kasir 2**, dan **Total keseluruhan** menjadi **Tunai** (uang fisik di tangan kasir), **QRIS** (masuk rekening), dan **Total** (termasuk saat disalin ke WhatsApp), sementara rekap per tenant tetap berupa satu angka gabungan dengan filter area tenant (`Semua` / `Ikhwan` / `Akhwat`). Admin juga dapat melihat pratinjau **Foto bukti** transaksi QRIS secara privat lewat modal.
   - Rekap Admin dibangun dari tab `Detail` dan `Transaksi` berstatus `aktif` (pesanan `batal` tidak dihitung).
   - Jika suatu tenant sudah terhapus dari tab `Tenant` tetapi pernah memiliki penjualan, tenant tersebut tetap muncul di tabel rekap menggunakan `nama_tenant` dari baris `Detail` terbaru disertai label `(dihapus)` agar pembagian uang tidak hilang.

---

## 2. Hak Akses & Tabel Peran

| Fitur / Aksi | Kasir 1 (`kasir1`) | Kasir 2 (`kasir2`) | Admin (`admin`) |
| :--- | :---: | :---: | :---: |
| Penyimpanan Token Sesi | `sessionStorage` (tahan refresh) | `sessionStorage` (tahan refresh) | Memori JS (refresh = login ulang) |
| Input Transaksi, Pembayaran Tunai/QRIS, & Foto Bukti | Ya (`K1-`, semua tenant) | Ya (`K2-`, semua tenant) | Tidak |
| Lihat, Edit, & Hapus (Batal) Riwayat Sendiri | Ya (`K1-`) | Ya (`K2-`) | Tidak |
| Kembalikan Transaksi Dibatalkan (`restoreTransaction`) | Tidak | Tidak | Ya |
| Hapus Permanen Transaksi Batal (`deleteTransaction` / massal) | Tidak | Tidak | Ya |
| Lihat Ringkasan Kasir Sendiri | Ya | Ya | Ya (semua kasir) |
| Tambah / Edit / Hapus Tenant & Produk | Ya (**semua area**) | Ya (**semua area**) | Ya (**semua area**) |
| Lihat Rekap Keuangan (Tunai/QRIS) & Salin Rekap WA | Tidak | Tidak | Ya |
| Lihat Foto Bukti QRIS (`getBukti`), Batalkan/Kembalikan/Hapus Permanen & Reset | Tidak | Tidak | Ya |

---

## 3. Struktur Folder & Google Sheets (5 Tab)

### Struktur Folder
```text
/index.html          -> Halaman utama (Login, Skeleton, Kasir 3 tab, Admin)
/favicon-dark.svg    -> Ikon untuk tema dark (kotak hitam + monogram "M" geometris putih, aktif saat ?theme=dark)
/favicon.svg         -> Ikon aplikasi default tema kertas (monogram "M" hijau + titik kuning)
/img/qris.jpg        -> Gambar QRIS resmi tunggal untuk Kasir 1 dan Kasir 2
/img/qris-contoh.svg -> Gambar QR contoh (cadangan untuk uji coba)
/css/style.css       -> Gaya antarmuka bernuansa kertas struk (aksen abu grafit netral untuk Kasir 1 & 2, biru tinta untuk Admin)
/css/dark-theme.css  -> Tema kedua dark (hitam pekat, garis tipis); opsional lewat ?theme=dark, tema kertas tetap default
/js/config.js        -> API_URL, BUKTI_QRIS_WAJIB, dan path tunggal QRIS_IMAGE
/js/api.js           -> Pembungkus fetch (POST text/plain, timeout 20 detik) & ping
/js/app.js           -> Sesi, kasirLabel, tema stasiun, modal, toast, tab indicator, MasterSync
/js/kasir.js         -> Halaman kasir (Transaksi semua tenant, Riwayat + Edit/Hapus, Kelola tenant & produk)
/js/admin.js         -> Halaman admin (Rekap Kasir 1/2 & per tenant, Transaksi + Lihat foto + Reset, Master)
/Code.gs             -> Backend Google Apps Script + Google Drive (satu file lengkap)
/README.md           -> Dokumentasi lengkap
```

### Struktur Google Sheets
Pembacaan dan penulisan di `Code.gs` menggunakan pemetaan nama header (`getColumnMap_`).

1. **`Tenant`**: `id` | `nama` | `area` (`ikhwan`/`akhwat`)
2. **`Produk`**: `id` | `id_tenant` | `nama_tenant` | `nama` | `harga` | `ketersediaan`
   - Kolom `nama_tenant` berisi rumus `=IFERROR(VLOOKUP(B{baris},Tenant!$A:$B,2,FALSE),"(tenant tidak ditemukan)")` agar otomatis mengikuti perubahan nama tenant. Jangan diubah manual.
   - Kolom `ketersediaan` bernilai `tersedia` (default) atau `habis` dengan dropdown validasi. Jika memakai sheet lama 5 kolom, jalankan `setupSheets` untuk menambahkan kolom `ketersediaan` secara otomatis tanpa menghapus data produk yang ada.
3. **`Transaksi`**: `no_pesanan` | `waktu` | `kasir` (`kasir1`/`kasir2`) | `metode` (`tunai`/`qris`) | `total` | `bayar` | `kembalian` | `status` (`aktif`/`batal`) | `bukti` (link Google Drive) | `diubah` (catatan waktu & pelaku edit/batal/kembalikan)
4. **`Detail`**: `no_pesanan` | `id_tenant` | `nama_tenant` | `id_produk` | `nama_produk` | `harga` | `qty` | `subtotal`
   - Kolom `nama_tenant`, `nama_produk`, dan `harga` disimpan sebagai **teks/angka tetap** (bukan rumus) agar catatan penjualan tidak berubah walau tenant/produk diedit atau dihapus.
5. **`Log`**: `waktu` | `aksi` | `no_pesanan` | `kasir` (`kasir1`/`kasir2`) | `metode` | `total` | `oleh` | `keterangan`
   - Menyimpan jejak audit penghapusan permanen (`aksi = "hapus_permanen"`, `oleh = "admin"`, `keterangan` berisi riwayat `diubah` + status foto). Tab `Log` berwarna abu-abu `#52615C` dan **tidak dihapus oleh `resetData`**; bila ingin membersihkan log setelah uji coba sebelum hari-H, hapus baris data (mulai baris 2 ke bawah) secara manual langsung di Google Sheets.

---

## 4. Langkah Setup, Migrasi, & Persiapan Sebelum Hari-H

### Setup & Deploy Apps Script
1. Buka Google Spreadsheet Anda.
   - Data di tab `Tenant` dan `Produk` tidak diubah maupun dihapus oleh `setupSheets` (format kolom tetap dipertahankan).
2. Tempel isi terbaru [`Code.gs`](Code.gs) di **Extensions > Apps Script** lalu simpan (`Ctrl+S`).
3. Jalankan fungsi **`setupSheets`** dan **`izinkanDrive`** dari dropdown toolbar editor Apps Script, lalu setujui izin akses **Google Sheets** dan **Google Drive** saat diminta. `setupSheets` akan memperbarui dropdown validasi kolom `kasir` menjadi `kasir1`/`kasir2` pada tab `Transaksi` dan `Log`.
4. Di **Project Settings > Script Properties**, pastikan terisi 3 password yang **berbeda satu sama lain**:
   - `PASS_KASIR1` -> password **Kasir 1** (fallback ke `PASS_IKHWAN` bila `PASS_KASIR1` belum diisi)
   - `PASS_KASIR2` -> password **Kasir 2** (fallback ke `PASS_AKHWAT` bila `PASS_KASIR2` belum diisi)
   - `PASS_ADMIN` -> password **Admin**
5. Lakukan **Deploy > Manage deployments > ikon pensil (Edit) > Version: New version > Deploy**.
6. **Reset data uji coba sebelum hari-H**: buka halaman **Admin > Transaksi**, gulir ke **Zona bahaya**, lalu jalankan **Reset semua data transaksi** (`RESET`) untuk membersihkan data transaksi uji coba serta mengosongkan `LAST_ORDER_K1` dan `LAST_ORDER_K2` (data `Tenant` dan `Produk` tetap aman).

### Gambar QRIS Tunggal (Satu Rekening)
- Aplikasi sudah dikonfigurasi memakai satu gambar QRIS di [`img/qris.jpg`](img/qris.jpg) melalui konstanta `QRIS_IMAGE = "img/qris.jpg"` di [`js/config.js`](js/config.js) untuk kedua kasir (**Kasir 1** dan **Kasir 2**).
- Jika ingin mengganti file QRIS, simpan file gambar baru ke folder `img/` (jangan dikompres berlebihan agar kode QR tetap tajam saat dipindai dari layar) lalu perbarui string `QRIS_IMAGE` di [`js/config.js`](js/config.js). Mengisinya dengan `""` akan menyembunyikan tombol **Tampilkan QRIS**.
- Modal **Tampilkan QRIS** menampilkan gambar utuh (`object-fit: contain`, lebar maks `440px`, tinggi disesuaikan tinggi layar) dengan nominal `Total Rp X` di bagian atas.

### Folder Foto Bukti & Privasi
- Foto bukti QRIS diunggah oleh backend ke folder Google Drive bernama **`Bukti Transaksi Market Day`** dengan penamaan `{no_pesanan}_{yyyyMMdd-HHmmss}.jpg` (ID folder otomatis disimpan di Script Properties `BUKTI_FOLDER_ID`).
- Seluruh file foto bersifat **PRIVAT** (tidak dibagikan lewat link publik). Saat Admin menekan tombol **Lihat foto**, backend mengambil bytes file lewat `DriveApp` dan mengirimkannya sebagai *data URL* ke aplikasi Admin.
- Menjalankan **Batalkan** transaksi tidak menghapus foto. Menjalankan **Hapus permanen** (`deleteTransaction` / `deleteCancelledTransactions`) memindahkan foto bukti transaksi tersebut ke **Sampah Google Drive** (`setTrashed(true)`), dan kegagalan memindahkan foto tidak menggagalkan penghapusan baris transaksi.
- Menjalankan **Reset data** menghapus seluruh baris `Transaksi` & `Detail` serta mengosongkan `LAST_ORDER_K1` dan `LAST_ORDER_K2` (penomoran pesanan mulai `001` lagi), **tetapi tidak menghapus tab `Log`, file foto di Google Drive, dan tidak menurunkan penghitung ID** (`NEXT_TENANT_NO`, `NEXT_PRODUCT_NO`).

### Ringkasan Lokasi Konfigurasi
| Yang Diatur | Lokasi File / Menu | Keterangan |
| :--- | :--- | :--- |
| `SPREADSHEET_ID`, `NAMA_EVENT`, batas percobaan login | Bagian `KONFIGURASI` di atas [`Code.gs`](Code.gs) | Kosongkan `SPREADSHEET_ID` jika script dibuat dari *Extensions > Apps Script* di dalam spreadsheet. |
| Link Web App Apps Script (`API_URL`), `BUKTI_QRIS_WAJIB`, `QRIS_IMAGE` | [`js/config.js`](js/config.js) | `QRIS_IMAGE` adalah satu string path gambar QRIS untuk kedua kasir (default `"img/qris.jpg"`). |
| Password (`PASS_KASIR1`, `PASS_KASIR2`, `PASS_ADMIN`) | Apps Script > **Project Settings > Script Properties** | Ketiganya wajib diisi (atau fallback lama `PASS_IKHWAN`/`PASS_AKHWAT`) dan **harus berbeda**. |
| Penghitung, Versi Master & Folder (`NEXT_TENANT_NO`, `NEXT_PRODUCT_NO`, `LAST_ORDER_K1`, `LAST_ORDER_K2`, `MASTER_VERSION`, `BUKTI_FOLDER_ID`) | Apps Script > **Project Settings > Script Properties** | Dikelola otomatis oleh server; `LAST_ORDER_*` menjaga nomor pesanan tidak mundur saat transaksi dihapus permanen, dan `MASTER_VERSION` naik `+1` setiap ada perubahan tenant/produk/status habis. |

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
| `bootstrap` | POST | Kasir | - | `{ role, config, masterVersion, tenants, products, lastOrderNumber, cashierSummary, recentTransactions }` |
| `getMaster` | POST | Kasir/Admin | `{ version? }` | `{ changed, version, config?, tenants?, products? }` (`changed: false` jika versi sama) |
| `saveTransaction` | POST | Kasir | `{ no_pesanan, metode?, bayar, items: [{ id_produk, qty }] }` | `{ duplicate, transaksi, summary }` |
| `getRiwayat` | POST | Kasir | - | `{ transactions, summary }` (semua pesanan milik kasir pemanggil) |
| `updateTransaction` | POST | Kasir | `{ no_pesanan, bayar, items: [{ id_produk, qty }] }` | `{ transaksi, summary }` |
| `uploadBukti` | POST | Kasir | `{ no_pesanan, image_base64 }` | `{ duplicate, no_pesanan, bukti }` |
| `getBukti` | POST | Admin | `{ no_pesanan }` | `{ no_pesanan, dataUrl, link }` |
| `saveTenant` | POST | Kasir/Admin | `{ id?, nama, area }` | `{ tenant, version }` |
| `saveProduct` | POST | Kasir/Admin | `{ id?, id_tenant, nama, harga }` | `{ product, version }` |
| `toggleProductStatus` | POST | Kasir/Admin | `{ id, ketersediaan? }` | `{ product, version }` |
| `deleteProduct` | POST | Kasir/Admin | `{ id }` | `{ deletedTenantIds, deletedProductIds, version }` |
| `deleteTenant` | POST | Kasir/Admin | `{ id, mode: "semua"\|"produk_saja" }` | `{ mode, tenantId, deletedTenantIds, deletedProductIds, version }` |
| `getAdminData` | POST | Admin | - | `{ config, masterVersion, tenants, products, recap, transactions }` |
| `cancelTransaction` | POST | Kasir/Admin | `{ no_pesanan }` | Kasir: `{ no_pesanan, status, diubah, summary }`; Admin: data admin terbaru |
| `restoreTransaction` | POST | Admin | `{ no_pesanan }` | Data admin terbaru (`batal` -> `aktif`) |
| `deleteTransaction` | POST | Admin | `{ no_pesanan }` | Data admin terbaru + `foto` (`dipindah ke sampah`/`tidak ada foto`/`gagal dipindah`) |
| `deleteCancelledTransactions` | POST | Admin | `{ confirmText: "HAPUS" }` | Data admin terbaru + `jumlah` |
| `resetData` | POST | Admin | `{ confirmText: "RESET" }` | Data admin terbaru (juga mengosongkan `LAST_ORDER_K1`/`K2`) |

---

## 6. Checklist Verifikasi Visual Google Sheets

Setelah menjalankan `setupSheets` di editor Apps Script, buka spreadsheet dan periksa poin berikut:
- [ ] Kelima tab (`Tenant`, `Produk`, `Transaksi`, `Detail`, `Log`) terbuat dengan warna tab hijau (`Tenant`, `Produk`), biru tinta (`Transaksi`, `Detail`), dan abu-abu (`Log`).
- [ ] Baris 1 pada setiap tab memiliki latar hijau tua `#0F5C4D`, teks putih tebal, tinggi 32px, dan dibekukan (*frozen*).
- [ ] Baris data (sampai baris 1000) berselang-seling putih `#FFFFFF` dan hijau sangat muda `#F1F5F3` dengan border tipis `#D5DDD9`.
- [ ] Kolom `harga`, `total`, `bayar`, `kembalian`, dan `subtotal` berformat `"Rp"#,##0` dan rata kanan; `qty` berformat `0`.
- [ ] Dropdown validasi data muncul di `Tenant.area` (`ikhwan`/`akhwat`), `Produk.ketersediaan` (`tersedia`/`habis`), `Transaksi.kasir` (`kasir1`/`kasir2`), `Transaksi.metode` (`tunai`/`qris`), `Transaksi.status` (`aktif`/`batal`), dan `Log.kasir` (`kasir1`/`kasir2`).
- [ ] Kolom `Produk.nama_tenant` berlatar abu muda dengan teks abu miring, memiliki catatan header, dan terisi otomatis oleh rumus `VLOOKUP`.
- [ ] Mengubah `Transaksi.status` menjadi `batal` otomatis membuat satu baris tersebut berwarna abu dan tercoret.

---

## 7. Checklist Uji Manual Aplikasi

1. **Dua HP Bersamaan (Kasir 1 & Kasir 2), Urutan ID Tenant, & Sinkronisasi Menu**
   - Login dengan password **Kasir 1** di HP A dan **Kasir 2** di HP B: header menampilkan judul besar **Kasir 1** / **Kasir 2** dengan aksen netral abu grafit.
   - Pastikan kedua HP melihat daftar tenant dari kedua area terurut berdasarkan ID tenant terkecil ke terbesar (`T001`, `T002`, ..., `T010`), dengan label kecil area pada judul tenant.
   - Lakukan transaksi bersamaan dari kedua HP (masing-masing memesan campuran produk Ikhwan dan Akhwat): HP A menghasilkan nomor `K1-001`, `K1-002`, ..., HP B menghasilkan `K2-001`, `K2-002`, ... tanpa bentrok.
   - Buka **Admin > Rekap**: pastikan total per kasir (**Kasir 1**, **Kasir 2**, Tunai/QRIS) dan pembagian uang **per tenant** (termasuk filter **Semua / Ikhwan / Akhwat**) cocok dengan hitungan manual.
2. **Transaksi Kasir, Kolom Uang Diterima, & Tombol Cepat**
   - Ketuk produk berulang dengan cepat: badge jumlah dan baris nota berubah seketika tanpa daftar menu digambar ulang.
   - Ketik `25250` dan `75000` di **Uang diterima**: terformat `25.250` / `75.000`, kembalian akurat; tempel `"Rp 50.000"` menjadi `50.000`; huruf dan `e` tertolak; tombol `Enter` menjalankan Bayar.
   - Uji tombol cepat: saat total `23.000` tampil `Uang pas`, `25.000`, `30.000`, `40.000`, `50.000`; saat nota kosong semua tombol tidak aktif.
   - Jika kembalian `>= Rp 100.000`, muncul peringatan `"Kembalian besar. Cek lagi nominal uang diterima."`
3. **Pembayaran QRIS Tunggal (`img/qris.jpg`) & Foto Bukti**
   - Pilih metode **QRIS** pada Kasir 1 dan Kasir 2: tombol **Tampilkan QRIS** muncul, membuka modal berisi tulisan besar `Total Rp X` dan gambar `img/qris.jpg` **utuh tidak terpotong** serta dapat dipindai dari layar HP lain (tanpa catatan QR contoh). Jika `QRIS_IMAGE` diisi `""`, tombol tersembunyi.
   - Pilih metode **QRIS** (lanjutan): input uang diterima, tombol cepat, dan kembalian menghilang; tombol Bayar nonaktif dengan alasan `"Tambahkan foto bukti dulu"` saat `BUKTI_QRIS_WAJIB = true`, dan muncul dua tombol sejajar **Ambil foto** serta **Dari galeri**.
   - Uji **Ambil foto** (kamera langsung di HP) dan **Dari galeri** (pilih file gambar dari galeri/file), termasuk memilih ulang foto yang sama dua kali berturut-turut tetap terdeteksi, serta uji file bukan gambar atau format yang tidak didukung browser menampilkan pesan `"Format foto tidak didukung. Pilih foto JPG atau PNG, atau ambil foto langsung."`: pratinjau muncul dengan tombol **Ganti foto** & **Hapus**, ukuran foto terkompres (target ~100–300 KB).
   - Klik **Bayar** pada pesanan QRIS: nota langsung kosong, transaksi terkirim lebih dulu, lalu foto bergerak `Mengunggah foto...` -> `Foto terkirim`, serta header kasir memisahkan **Uang di kasir** (Tunai saja) dan **QRIS**.
   - Simulasikan mode offline saat membayar QRIS/unggah foto -> status **Foto belum terkirim** + **Kirim ulang**, peringatan `beforeunload` muncul, lalu kirim ulang saat online berhasil tanpa duplikat di Drive. Admin dapat membuka **Lihat foto** di tab **Transaksi**.
4. **Tab Riwayat Kasir (Isolasi Kepemilikan, Edit, Hapus = Batal)**
   - Buka tab **Riwayat** di Kasir 1 dan Kasir 2: Kasir 1 hanya melihat `K1-`, Kasir 2 hanya melihat `K2-`.
   - Edit pesanan **Tunai** (termasuk menambah produk dari area mana pun) dan **QRIS** (`bayar = total`, `kembalian = 0`, bukti tetap ada).
   - Putuskan koneksi internet saat Edit/Hapus: tampil toast gagal dengan **Coba lagi** dan *rollback* bekerja.
   - **Hapus** pesanan di tab Riwayat: status jadi `batal`, kolom `diubah` terisi `... | batal oleh kasir1` (atau `kasir2`), keluar dari ringkasan & rekap, dan nomor urut tetap lanjut.
5. **Kelola Tenant & Produk Bersama, Status Habis/Tersedia, & Sinkronisasi 20 Detik**
   - Di tab **Kelola tenant & produk** pada Kasir 1 maupun Kasir 2: uji filter **Semua | Ikhwan | Akhwat**, tambah tenant dengan pilihan area Ikhwan/Akhwat, tambah dua produk berturut-turut (baris lain tidak berkedip, fokus/hover terjaga, `(Menyimpan...)` hilang tanpa menggeser nama), edit, dan hapus dengan **Urungkan** 5 detik.
   - Tekan tombol **Habis** pada salah satu produk di HP A (Kelola atau modal): di menu Transaksi HP A produk langsung redup berlabel `HABIS` dan tidak bisa diklik.
   - Biarkan HP B terbuka (dengan sebuah item di keranjang): dalam ±20 detik HP B otomatis menyinkronkan status `HABIS` tanpa menghapus keranjang; jika item yang sudah ada di keranjang berubah jadi `Habis`, muncul peringatan dan tombol **Bayar** terkunci sampai item dihapus atau tersedia lagi.
   - Saat kasir mengetik di modal Kelola di HP B dan pembaruan menu masuk dari HP A, daftar Kelola diperbarui tanpa menutup modal atau merusak isian form.
   - Pindah ke tab **Transaksi** setelah mengubah produk di tab **Kelola**: menu produk dan nota langsung mencerminkan perubahan.
   - Uji kolom **Harga (Rp)** di form produk kasir dan admin: terformat ribuan otomatis, non-digit & *paste* tersaring, maks 9 digit, tidak berubah saat scroll mouse.
6. **Kembalikan & Hapus Permanen (Admin)**
   - Uji **Kembalikan** transaksi yang dibatalkan kasir -> rekap kembali seperti semula dan kasir bisa mengedit lagi.
   - Uji **Hapus permanen** (satuan & massal dengan ketik `HAPUS`) -> baris hilang dari `Transaksi` & `Detail`, tercatat di `Log` dengan `kasir1`/`kasir2`, foto masuk ke Sampah Drive, dan penomoran `K1-`/`K2-` tidak mundur.
7. **Tampilan 360px & Keyboard**
   - Pada lebar `360px`, tidak ada scroll horizontal, bilah bawah menampilkan total dan tombol **Bayar** untuk menggulir ke nota, modal QRIS tampil sebagai bottom sheet yang dapat digulir bila perlu, dan `prefers-reduced-motion` menghentikan animasi.
