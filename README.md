# Aplikasi Web Kasir (POS) — Market Day Sekolah

Aplikasi Point of Sale (POS) berbasis web statis (HTML, CSS, JavaScript murni) dengan backend Google Apps Script dan database Google Sheets. Dirancang sederhana dan cepat untuk acara **Market Day Sekolah**: dua pos kasir utama (**Kasir Ikhwan** dan **Kasir Akhwat**) dan satu panel **Admin** untuk pemantauan dan rekap pembagian uang tenant.

---

## 1. Fitur Utama

1. **Pencatatan Pesanan & Pembayaran Cepat (Tunai / QRIS, Optimistic UI)**
   - Ketuk tombol produk untuk menambah ke nota tanpa menggambar ulang daftar produk (manipulasi DOM langsung + *event delegation*).
   - **Metode Tunai** (default): kolom **Uang diterima** dengan awalan `Rp`, pemformatan ribuan otomatis saat mengetik, tombol kosongkan `×`, tombol **Uang pas** + 4 nominal cepat dinamis, serta peringatan non-blokir jika kembalian >= Rp 100.000.
   - **Metode QRIS**: otomatis menetapkan `bayar = total` dan `kembalian = 0`. Kasir dapat memunculkan modal gambar QR lewat **Tampilkan QRIS** (secara default memakai QR contoh `img/qris-contoh.svg`; ganti dengan gambar QRIS asli di `js/config.js` sebelum hari-H) serta menambahkan foto bukti melalui dua pilihan yang sama bobotnya: **Ambil foto** (langsung membuka kamera belakang dengan `capture="environment"`) atau **Dari galeri** (memilih file gambar yang sudah tersimpan tanpa atribut `capture`). Kedua sumber otomatis dikonversi dan dikompres di browser ke JPEG sisi terpanjang maks 1280px kualitas 0.7 (target 100–300 KB). Foto dari galeri seperti JPG, PNG, atau WEBP (serta HEIC pada browser/perangkat yang mendukung dekode gambar) akan diubah menjadi JPEG saat kompresi; jika browser gagal membaca format gambar (misalnya HEIC yang tidak didukung), aplikasi menampilkan pesan penolakan yang jelas tanpa menyimpan foto. Setelah foto terpilih, tersedia tombol **Ganti foto** (membuka kembali dua tombol sumber foto di bawah pratinjau) dan **Hapus**. Data foto sementara hanya disimpan di memori JS (tidak di `localStorage` atau `sessionStorage`).
   - Setelah **Bayar**, nota langsung kosong untuk pelanggan berikutnya. Transaksi dikirim lebih dulu lewat antrean berurutan, lalu foto bukti diunggah ke Google Drive (`uploadBukti`) pada antrean yang sama setelah transaksi terkirim.
   - **Batasan Penting**: aplikasi ini hanya **mencatat** metode pembayaran QRIS dan menyimpan foto bukti yang diambil kasir; aplikasi **tidak terhubung ke gateway pembayaran** dan **tidak memverifikasi otomatis** apakah dana benar-benar sudah masuk di mutasi rekening/QRIS.
2. **Tab Riwayat Transaksi Kasir (Lihat, Edit, Hapus = Batal)**
   - Setiap kasir memiliki tab **Riwayat** untuk melihat seluruh transaksi miliknya sendiri (kasir Ikhwan hanya melihat `IKH-`, kasir Akhwat hanya `AKH-`), dilengkapi pencarian nomor pesanan dan filter **Semua / Aktif / Batal**.
   - **Edit transaksi**: hanya untuk pesanan berstatus `aktif` milik kasir tersebut. Item yang sudah ada pada transaksi mempertahankan snapshot harga dan nama lama dari `Detail` (produk yang sudah dihapus dari master boleh dikurangi/dibuang, tetapi tidak boleh ditambah qty-nya); item baru memakai harga terkini server dari area kasir tersebut. Metode pembayaran (`tunai`/`qris`) tidak dapat diubah.
   - **Hapus & Kembalikan transaksi**: kasir hanya boleh menghapus (membatalkan) pesanan miliknya sendiri. Menghapus mengubah status menjadi `batal` tanpa menghilangkan baris Sheet atau foto Drive. **Hanya Admin** yang dapat mengembalikan transaksi berstatus `batal` kembali menjadi `aktif` (`restoreTransaction`), sehingga pesanan dihitung lagi di rekap dan dapat diedit kembali oleh kasir.
   - **Hapus permanen (dua langkah, khusus Admin)**: pesanan harus berstatus `batal` terlebih dahulu sebelum dapat dihapus permanen satu per satu (`deleteTransaction`) atau massal lewat filter Dibatalkan (`deleteCancelledTransactions` + ketik `"HAPUS"`). Penghapusan permanen membuang baris dari tab `Transaksi` & `Detail`, memindahkan foto bukti di Google Drive ke **Sampah** (`setTrashed(true)`), serta mencatat jejaknya ke tab **`Log`**.
   - **Penomoran pesanan tidak dipakai ulang**: nomor urut pesanan per kasir disimpan di Script Properties (`LAST_ORDER_IKH` dan `LAST_ORDER_AKH`) sehingga penghapusan permanen tidak memundurkan nomor pesanan berikutnya (baru mulai dari `001` lagi setelah `resetData`).
   - **Format catatan riwayat (`diubah`)**: setiap aksi edit, batal, atau pengembalian **ditambahkan di belakang** isi lama dengan pemisah `" ; "` (maksimal 500 karakter, membuang entri tertua bila melebihi), berformat `{yyyy-MM-dd HH:mm:ss} | {aksi} oleh {peran}` (`aksi`: `diedit`, `batal`, `dikembalikan`).
   - Edit dan Hapus berjalan dengan *Optimistic UI* lewat antrean berurutan dan otomatis memperbarui ringkasan kasir serta rekap Admin.
3. **Pemisahan Wilayah Kasir**
   - **Kasir Ikhwan** hanya melihat dan menerima pesanan produk dari tenant area `ikhwan`.
   - **Kasir Akhwat** hanya melihat dan menerima pesanan produk dari tenant area `akhwat`.
   - **Admin** memantau dan mengelola seluruh area.
4. **Hapus Baris Master & Keamanan Riwayat Transaksi**
   - Di menu Kelola Tenant & Produk, setiap baris hanya punya dua tombol: **Edit** dan **Hapus** (dengan jendela **Urungkan** 5 detik).
   - Menekan **Hapus** benar-benar menghapus baris dari Google Sheets (dari baris paling bawah ke atas di dalam `LockService`).
   - Riwayat transaksi tetap aman karena tab `Detail` menyimpan **salinan teks** `nama_tenant`, `nama_produk`, dan `harga` saat transaksi terjadi.
   - Penghitung ID (`NEXT_TENANT_NO` & `NEXT_PRODUCT_NO` di Script Properties) terus naik dan tidak pernah dipakai ulang atau direset, sehingga ID tenant/produk lama di `Detail` tidak akan bertabrakan dengan item baru.
5. **Pembagian Uang per Kasir (Tunai vs QRIS) & per Tenant**
   - Header Kasir memisahkan **Uang di kasir** (hanya transaksi **Tunai** aktif) dan **QRIS** (transaksi QRIS aktif).
   - Rekap Admin memecah pemasukan tiap kasir dan total keseluruhan menjadi **Tunai** (uang fisik di tangan kasir), **QRIS** (masuk rekening), dan **Total** (termasuk saat disalin ke WhatsApp), sementara rekap per tenant tetap berupa satu angka gabungan. Admin juga dapat melihat pratinjau **Foto bukti** transaksi QRIS secara privat lewat modal.
   - Rekap Admin dibangun dari tab `Detail` dan `Transaksi` berstatus `aktif` (pesanan `batal` tidak dihitung).
   - Jika suatu tenant sudah terhapus dari tab `Tenant` tetapi pernah memiliki penjualan, tenant tersebut tetap muncul di tabel rekap menggunakan `nama_tenant` dari baris `Detail` terbaru disertai label `(dihapus)` agar pembagian uang tidak hilang.

---

## 2. Hak Akses & Tabel Peran

| Fitur / Aksi | Kasir Ikhwan (`ikhwan`) | Kasir Akhwat (`akhwat`) | Admin (`admin`) |
| :--- | :---: | :---: | :---: |
| Penyimpanan Token Sesi | `sessionStorage` (tahan refresh) | `sessionStorage` (tahan refresh) | Memori JS (refresh = login ulang) |
| Input Transaksi, Pembayaran Tunai/QRIS, & Foto Bukti | Ya (`IKH-`, area Ikhwan) | Ya (`AKH-`, area Akhwat) | Tidak |
| Lihat, Edit, & Hapus (Batal) Riwayat Sendiri | Ya (`IKH-`) | Ya (`AKH-`) | Tidak |
| Kembalikan Transaksi Dibatalkan (`restoreTransaction`) | Tidak | Tidak | Ya |
| Hapus Permanen Transaksi Batal (`deleteTransaction` / massal) | Tidak | Tidak | Ya |
| Lihat Ringkasan Kasir Sendiri | Ya | Ya | Ya (semua kasir) |
| Tambah / Edit / Hapus Tenant & Produk | Ya (**khusus area Ikhwan**) | Ya (**khusus area Akhwat**) | Ya (**semua area**) |
| Lihat Rekap Keuangan (Tunai/QRIS) & Salin Rekap WA | Tidak | Tidak | Ya |
| Lihat Foto Bukti QRIS (`getBukti`), Batalkan/Kembalikan/Hapus Permanen & Reset | Tidak | Tidak | Ya |

---

## 3. Struktur Folder & Google Sheets (5 Tab)

### Struktur Folder
```text
/index.html        -> Halaman utama (Login, Skeleton, Kasir 3 tab, Admin)
/favicon-dark.svg -> Ikon untuk tema dark (kotak hitam + monogram "M" geometris putih, aktif saat ?theme=dark)
/favicon.svg       -> Ikon aplikasi default tema kertas (monogram "M" hijau + titik kuning)
/img/qris-contoh.svg -> Gambar QR contoh bawaan (aman untuk uji coba sebelum hari-H)
/css/style.css     -> Gaya antarmuka bernuansa kertas struk (system-ui, satu aksen per peran)
/css/dark-theme.css -> Tema kedua dark (hitam pekat, garis tipis, Geist); opsional lewat ?theme=dark, tema kertas tetap default
/js/config.js      -> API_URL, BUKTI_QRIS_WAJIB, dan path QRIS_IMAGE per kasir
/js/api.js         -> Pembungkus fetch (POST text/plain, timeout 20 detik) & ping
/js/app.js         -> Sesi, warna stasiun, modal, toast, tab indicator, MasterSync
/js/kasir.js       -> Halaman kasir (Transaksi, Riwayat + Edit/Hapus, Kelola tenant & produk)
/js/admin.js       -> Halaman admin (Rekap Tunai/QRIS, Transaksi + Lihat foto + Reset, Master)
/Code.gs           -> Backend Google Apps Script + Google Drive (satu file lengkap)
/README.md         -> Dokumentasi lengkap
```

### Struktur Google Sheets Baru
Pembacaan dan penulisan di `Code.gs` menggunakan pemetaan nama header (`getColumnMap_`).

1. **`Tenant`**: `id` | `nama` | `area` (`ikhwan`/`akhwat`)
2. **`Produk`**: `id` | `id_tenant` | `nama_tenant` | `nama` | `harga`
   - Kolom `nama_tenant` berisi rumus `=IFERROR(VLOOKUP(B{baris},Tenant!$A:$B,2,FALSE),"(tenant tidak ditemukan)")` agar otomatis mengikuti perubahan nama tenant. Jangan diubah manual.
3. **`Transaksi`**: `no_pesanan` | `waktu` | `kasir` | `metode` (`tunai`/`qris`) | `total` | `bayar` | `kembalian` | `status` (`aktif`/`batal`) | `bukti` (link Google Drive) | `diubah` (catatan waktu & pelaku edit/batal)
4. **`Detail`**: `no_pesanan` | `id_tenant` | `nama_tenant` | `id_produk` | `nama_produk` | `harga` | `qty` | `subtotal`
   - Kolom `nama_tenant`, `nama_produk`, dan `harga` disimpan sebagai **teks/angka tetap** (bukan rumus) agar catatan penjualan tidak berubah walau tenant/produk diedit atau dihapus.
5. **`Log`**: `waktu` | `aksi` | `no_pesanan` | `kasir` | `metode` | `total` | `oleh` | `keterangan`
   - Menyimpan jejak audit penghapusan permanen (`aksi = "hapus_permanen"`, `oleh = "admin"`, `keterangan` berisi riwayat `diubah` + status foto). Tab `Log` berwarna abu-abu `#52615C` dan **tidak dihapus oleh `resetData`**; bila ingin membersihkan log setelah uji coba sebelum hari-H, hapus baris data (mulai baris 2 ke bawah) secara manual langsung di Google Sheets.

---

## 4. Langkah Migrasi & Setup

### Migrasi, Izin Google Drive, & Mengganti QR Contoh
1. Buka Google Spreadsheet Anda.
   - Jika tab `Tenant` atau `Produk` masih memakai struktur kolom `status` versi lama, hapus tab tersebut dulu.
   - Jika tab `Transaksi` sudah ada versi 7 kolom maupun 9 kolom (belum ada `metode`, `bukti`, atau `diubah`), **tidak perlu dihapus**: `setupSheets` otomatis menambahkan kolom yang belum ada tanpa menghapus transaksi lama (baris lama tanpa `metode` diisi `tunai`).
2. Tempel isi terbaru [`Code.gs`](Code.gs) di **Extensions > Apps Script** lalu simpan (`Ctrl+S`).
3. **Wajib — Setujui Izin Drive Sebelum Deploy**: jalankan fungsi **`izinkanDrive`** (atau **`setupSheets`**) dari dropdown fungsi di editor Apps Script, lalu setujui izin akses **Google Sheets** dan **Google Drive** saat diminta. Fungsi `izinkanDrive` memastikan folder `Bukti Transaksi Market Day` terbentuk sebelum acara.
4. Lakukan **Deploy > Manage deployments > ikon pensil (Edit) > Version: New version > Deploy**.
5. **Mengganti QR contoh dengan QRIS asli**:
   - Simpan file gambar QRIS pos Ikhwan & Akhwat ke folder `img/` (misalnya `img/qris-ikhwan.png` dan `img/qris-akhwat.png`).
   - Buka [`js/config.js`](js/config.js) dan ubah nilai `QRIS_IMAGE` dari `"img/qris-contoh.svg"` menjadi path file asli tersebut (atau isi `""` bila tidak ingin menampilkan gambar QR di layar kasir).
   - Pastikan folder `img/` ikut di-commit dan tidak diabaikan di `.gitignore` saat deploy static site.

### Folder Foto Bukti, Privasi, & Reset Data
- Foto bukti QRIS diunggah oleh backend ke folder Google Drive bernama **`Bukti Transaksi Market Day`** dengan penamaan `{no_pesanan}_{yyyyMMdd-HHmmss}.jpg` (ID folder otomatis disimpan di Script Properties `BUKTI_FOLDER_ID`).
- Seluruh file foto bersifat **PRIVAT** (tidak dibagikan lewat link publik). Saat Admin menekan tombol **Lihat foto**, backend mengambil bytes file lewat `DriveApp` dan mengirimkannya sebagai *data URL* ke aplikasi Admin.
- Menjalankan **Batalkan** transaksi tidak menghapus foto. Menjalankan **Hapus permanen** (`deleteTransaction` / `deleteCancelledTransactions`) memindahkan foto bukti transaksi tersebut ke **Sampah Google Drive** (`setTrashed(true)`), dan kegagalan memindahkan foto tidak menggagalkan penghapusan baris transaksi.
- Menjalankan **Reset data** menghapus seluruh baris `Transaksi` & `Detail` serta mengosongkan `LAST_ORDER_IKH` dan `LAST_ORDER_AKH` (penomoran pesanan mulai `001` lagi), **tetapi tidak menghapus tab `Log`, file foto di Google Drive, dan tidak menurunkan penghitung ID** (`NEXT_TENANT_NO`, `NEXT_PRODUCT_NO`).

### Ringkasan Lokasi Konfigurasi
| Yang Diatur | Lokasi File / Menu | Keterangan |
| :--- | :--- | :--- |
| `SPREADSHEET_ID`, `NAMA_EVENT`, batas percobaan login | Bagian `KONFIGURASI` di atas [`Code.gs`](Code.gs) | Kosongkan `SPREADSHEET_ID` jika script dibuat dari *Extensions > Apps Script* di dalam spreadsheet. |
| Link Web App Apps Script (`API_URL`), `BUKTI_QRIS_WAJIB`, `QRIS_IMAGE` | [`js/config.js`](js/config.js) | Atur `BUKTI_QRIS_WAJIB` (`true`/`false`) dan path gambar QR statis per kasir (opsional). |
| Password (`PASS_IKHWAN`, `PASS_AKHWAT`, `PASS_ADMIN`) | Apps Script > **Project Settings > Script Properties** | Ketiganya wajib diisi dan **harus berbeda** satu sama lain. |
| Penghitung & Folder (`NEXT_TENANT_NO`, `NEXT_PRODUCT_NO`, `LAST_ORDER_IKH`, `LAST_ORDER_AKH`, `BUKTI_FOLDER_ID`) | Apps Script > **Project Settings > Script Properties** | Dikelola otomatis oleh server; `LAST_ORDER_*` menjaga nomor pesanan tidak mundur saat transaksi dihapus permanen. |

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
| `saveTransaction` | POST | Kasir | `{ no_pesanan, metode?, bayar, items: [{ id_produk, qty }] }` | `{ duplicate, transaksi, summary }` |
| `getRiwayat` | POST | Kasir | - | `{ transactions, summary }` (semua pesanan milik kasir pemanggil) |
| `updateTransaction` | POST | Kasir | `{ no_pesanan, bayar, items: [{ id_produk, qty }] }` | `{ transaksi, summary }` |
| `uploadBukti` | POST | Kasir | `{ no_pesanan, image_base64 }` | `{ duplicate, no_pesanan, bukti }` |
| `getBukti` | POST | Admin | `{ no_pesanan }` | `{ no_pesanan, dataUrl, link }` |
| `saveTenant` | POST | Kasir/Admin | `{ id?, nama, area }` | `{ tenant }` |
| `saveProduct` | POST | Kasir/Admin | `{ id?, id_tenant, nama, harga }` | `{ product }` |
| `deleteProduct` | POST | Kasir/Admin | `{ id }` | `{ deletedTenantIds, deletedProductIds }` |
| `deleteTenant` | POST | Kasir/Admin | `{ id, mode: "semua"\|"produk_saja" }` | `{ mode, tenantId, deletedTenantIds, deletedProductIds }` |
| `getAdminData` | POST | Admin | - | `{ config, tenants, products, recap, transactions }` |
| `cancelTransaction` | POST | Kasir/Admin | `{ no_pesanan }` | Kasir: `{ no_pesanan, status, diubah, summary }`; Admin: data admin terbaru |
| `restoreTransaction` | POST | Admin | `{ no_pesanan }` | Data admin terbaru (`batal` -> `aktif`) |
| `deleteTransaction` | POST | Admin | `{ no_pesanan }` | Data admin terbaru + `foto` (`dipindah ke sampah`/`tidak ada foto`/`gagal dipindah`) |
| `deleteCancelledTransactions` | POST | Admin | `{ confirmText: "HAPUS" }` | Data admin terbaru + `jumlah` |
| `resetData` | POST | Admin | `{ confirmText: "RESET" }` | Data admin terbaru (juga mengosongkan `LAST_ORDER_IKH`/`AKH`) |

---

## 6. Checklist Verifikasi Visual Google Sheets

Setelah menjalankan `setupSheets` di editor Apps Script, buka spreadsheet dan periksa poin berikut:
- [ ] Kelima tab (`Tenant`, `Produk`, `Transaksi`, `Detail`, `Log`) terbuat dengan warna tab hijau (`Tenant`, `Produk`), biru tinta (`Transaksi`, `Detail`), dan abu-abu (`Log`).
- [ ] Baris 1 pada setiap tab memiliki latar hijau tua `#0F5C4D`, teks putih tebal, tinggi 32px, dan dibekukan (*frozen*).
- [ ] Baris data (sampai baris 1000) berselang-seling putih `#FFFFFF` dan hijau sangat muda `#F1F5F3` dengan border tipis `#D5DDD9`.
- [ ] Kolom `harga`, `total`, `bayar`, `kembalian`, dan `subtotal` berformat `"Rp"#,##0` dan rata kanan; `qty` berformat `0`.
- [ ] Dropdown validasi data muncul di `Tenant.area` (`ikhwan`/`akhwat`), `Transaksi.kasir` (`ikhwan`/`akhwat`), `Transaksi.metode` (`tunai`/`qris`), dan `Transaksi.status` (`aktif`/`batal`).
- [ ] Kolom `Produk.nama_tenant` berlatar abu muda dengan teks abu miring, memiliki catatan header, dan terisi otomatis oleh rumus `VLOOKUP`.
- [ ] Mengubah `Transaksi.status` menjadi `batal` otomatis membuat satu baris tersebut berwarna abu dan tercoret.

---

## 7. Checklist Uji Manual Aplikasi

1. **Transaksi Kasir, Kolom Uang Diterima, & Tombol Cepat**
   - Ketuk produk berulang dengan cepat: badge jumlah dan baris nota berubah seketika tanpa daftar menu digambar ulang.
   - Ketik `25250` dan `75000` di **Uang diterima**: terformat `25.250` / `75.000`, kembalian akurat; tempel `"Rp 50.000"` menjadi `50.000`; huruf dan `e` tertolak; tombol `Enter` menjalankan Bayar.
   - Uji tombol cepat: saat total `23.000` tampil `Uang pas`, `25.000`, `30.000`, `40.000`, `50.000`; saat nota kosong semua tombol tidak aktif.
   - Jika kembalian `>= Rp 100.000`, muncul peringatan `"Kembalian besar. Cek lagi nominal uang diterima."`
2. **Pembayaran QRIS & Foto Bukti**
   - Pilih metode **QRIS** pada Kasir Ikhwan dan Kasir Akhwat: tombol **Tampilkan QRIS** muncul, membuka modal berisi tulisan besar `Total Rp X`, gambar `QR contoh`, serta catatan *"Ini QR contoh. Ganti dengan QRIS asli di js/config.js."* Jika `QRIS_IMAGE` diisi `""`, tombol tersembunyi; jika path gambar salah, tampil pesan gagal muat.
   - Pilih metode **QRIS** (lanjutan): input uang diterima, tombol cepat, dan kembalian menghilang; tombol Bayar nonaktif dengan alasan `"Tambahkan foto bukti dulu"` saat `BUKTI_QRIS_WAJIB = true`, dan muncul dua tombol sejajar **Ambil foto** serta **Dari galeri**.
   - Uji **Ambil foto** (kamera langsung di HP) dan **Dari galeri** (pilih file gambar dari galeri/file), termasuk memilih ulang foto yang sama dua kali berturut-turut tetap terdeteksi, serta uji file bukan gambar atau format yang tidak didukung browser menampilkan pesan `"Format foto tidak didukung. Pilih foto JPG atau PNG, atau ambil foto langsung."` tanpa merusak pratinjau/data: pratinjau muncul dengan tombol **Ganti foto** (menampilkan kembali **Ambil foto** dan **Dari galeri** di bawah pratinjau) & **Hapus**, ukuran foto terkompres (target ~100–300 KB).
   - Coba ganti metode ke **Tunai** saat sudah ada foto: muncul dialog konfirmasi penghapusan foto; jika disetujui foto terhapus.
   - Klik **Bayar** pada pesanan QRIS: nota langsung kosong untuk pelanggan berikutnya, transaksi terkirim lebih dulu, lalu status foto bergerak `Mengunggah foto...` -> `Foto terkirim`, serta header kasir memisahkan **Uang di kasir** (Tunai saja) dan **QRIS**.
   - Simulasikan mode offline saat membayar QRIS atau saat unggah foto: status menjadi **Foto belum terkirim** + tombol **Kirim ulang**, peringatan muncul saat menutup/refresh tab (`beforeunload`), dan menekan **Kirim ulang** saat online berhasil mengunggah foto tanpa duplikat di Drive.
   - Masuk sebagai **Admin**: periksa pecahan Tunai/QRIS pada Rekap & Salin WhatsApp, lalu buka tab **Transaksi** dan tekan **Lihat foto** pada pesanan QRIS untuk memastikan pratinjau foto tampil dari Google Drive.
3. **Tab Riwayat Kasir (Lihat, Edit, Hapus, & Sinkron Lintas Perangkat)**
   - Buka kasir di dua HP berbeda (HP A dan HP B): buat transaksi di HP A, lalu buka tab **Riwayat** dan tekan **Muat ulang** di HP B — transaksi muncul di daftar riwayat HP B; kasir Ikhwan hanya melihat `IKH-`, kasir Akhwat hanya `AKH-`.
   - Uji transaksi yang masih berstatus `Mengirim` di tab Riwayat: tampil di paling atas, tombol **Edit** dan **Hapus** tidak aktif sampai selesai terkirim.
   - Edit pesanan **Tunai** (ubah qty, hapus item, tambah produk, ubah uang diterima) dan edit pesanan **QRIS** (cek metode tetap QRIS, `bayar = total`, `kembalian = 0`, foto bukti tetap ada). Pastikan pesanan berubah instan (*Menyimpan...*), tanda `diubah` muncul di kasir & tab Transaksi Admin, dan angka rekap Admin cocok dengan hitungan manual.
   - Putuskan koneksi internet lalu coba **Edit** atau **Hapus** pesanan di tab Riwayat: tampil toast gagal dengan tombol **Coba lagi** dan data di layar kembali seperti semula (*rollback*).
   - **Hapus** pesanan di tab Riwayat: pastikan baris di Sheet berstatus `batal` (tidak hilang), kolom `diubah` terisi `... | batal oleh ...`, pesanan keluar dari ringkasan kasir serta rekap Admin, dan pesanan baru berikutnya tetap melanjutkan nomor urut terakhir.
4. **Kembalikan & Hapus Permanen Transaksi Dibatalkan (Admin)**
   - Kasir membatalkan satu pesanan miliknya (misal QRIS berfoto bukti) di tab **Riwayat** (cek rekap Admin berkurang dan muncul baris info `"Dibatalkan: N pesanan, Rp X (oleh kasir: n, oleh admin: m)"` di tab **Rekap**).
   - Admin menekan tombol **Lihat** pada baris info dibatalkan (atau memilih filter **Dibatalkan (N)** di tab **Transaksi**): baris tampil redup dengan keterangan `"dibatalkan oleh kasir ..., ..."`, tombol **Kembalikan**, dan tombol **Hapus permanen** (baris aktif tidak punya tombol hapus permanen).
   - Admin membuka **Rincian** pesanan untuk memastikan riwayat catatan berurutan waktu tampil lengkap (dipisah `" ; "`).
   - Uji **Kembalikan**: Admin menekan **Kembalikan** -> konfirmasi `"Kembalikan pesanan ...? Pesanan akan dihitung lagi di rekap."`: toast `"Pesanan ... dikembalikan"` muncul, status kembali aktif, foto bukti QRIS (jika ada) tetap tersedia, rekap kembali seperti semula (termasuk ikut tersalin di WA), dan kasir bisa memuat ulang **Riwayat** serta mengedit pesanan itu lagi.
   - Uji **Hapus permanen satu pesanan**: Admin masuk ke filter **Dibatalkan (N)**, menekan **Hapus permanen** -> konfirmasi `"Hapus permanen pesanan ...?"`: toast `"Pesanan ... dihapus permanen"` muncul, baris hilang dari tab `Transaksi` & `Detail` Google Sheets, tercatat satu baris di tab **`Log`** (`aksi = hapus_permanen`), foto bukti masuk ke **Sampah Google Drive**, dan pesanan baru kasir berikutnya tetap melanjutkan nomor urut tertinggi (tidak mengulang nomor yang dihapus).
   - Uji **Hapus massal**: pada filter **Dibatalkan** dengan `> 0` transaksi batal, klik **"Hapus semua yang dibatalkan (N)"** -> tombol konfirmasi tetap nonaktif sebelum mengetik persis `HAPUS` -> semua transaksi batal terhapus permanen dan baris Log tertulis sekaligus; bila filter Dibatalkan kosong tampil `"Tidak ada pesanan yang dibatalkan."`
5. **Isolasi Wilayah Kasir**
   - Kasir Ikhwan hanya melihat tenant/produk area `ikhwan`, Kasir Akhwat hanya area `akhwat`. Request manual berisi produk area lain ditolak oleh server.
6. **Hapus Permanen, Urungkan 5 Detik, & Rekap Tenant Terhapus**
   - Klik **Hapus** produk atau tenant lalu klik **Urungkan** dalam 5 detik: item kembali tanpa request ke server.
   - Hapus produk/tenant yang sudah pernah dipesan dan biarkan 5 detik: baris hilang dari tab `Produk`/`Tenant`, `Detail` tetap utuh, transaksi baru untuk produk tersebut ditolak dengan toast `"Produk sudah dihapus. Muat ulang daftar produk."` (daftar produk dimuat ulang otomatis), dan rekap Admin tetap menampilkan tenant itu dengan label `(dihapus)` dan nominal uang yang tepat.
   - Buat tenant/produk baru setelah menghapus item dengan ID tertinggi (dan setelah `resetData`): ID baru tetap lanjut naik dan tidak pernah memakai ulang ID lama.
7. **Tampilan 360px & Keyboard**
   - Pada lebar `360px`, tidak ada scroll horizontal, bilah bawah menampilkan total dan tombol **Bayar** untuk menggulir ke nota, tab indicator selalu berada di tab aktif, modal dapat ditutup lewat `ESC` dan klik luar, dan `prefers-reduced-motion` menghentikan animasi.
8. **Kelola Tenant & Produk (Tanpa Kedip, Fokus Tetap, & Input Harga)**
   - Tambahkan dua produk berturut-turut di tab **Kelola tenant & produk** (dan tab **Tenant & produk** admin): baris lain tidak berkedip atau ikut dibuat ulang.
   - Arahkan kursor (*hover*) atau fokus keyboard ke tombol pada baris lain saat server membalas: status hover/fokus tetap terjaga dan penanda `(Menyimpan...)` hilang tanpa membuat nama produk bergeser/berpindah baris.
   - Putuskan koneksi internet lalu simpan/edit produk atau tenant: *rollback* mengembalikan tampilan tanpa kedipan seluruh daftar.
   - Tekan **Hapus** lalu klik **Urungkan** dalam 5 detik: baris kembali di posisinya dan item yang sempat masuk nota ikut pulih bila dibatalkan; bila dihapus melewati 5 detik lalu pindah ke tab **Transaksi**, menu produk dan nota langsung mencerminkan perubahan (tambah, edit nama/harga, maupun hapus).
   - Gulir daftar panjang lalu tambah/edit item: posisi scroll halaman tidak melompat ke atas.
   - Uji kolom **Harga (Rp)** di form produk kasir dan admin: mengetik `15000` terformat `15.000`, karakter non-angka (huruf, `.`, `,`, `-`, `e`) dan *paste* non-digit tersaring, maksimal 9 digit, tidak ada panah naik/turun maupun perubahan saat scroll mouse, dan nilai yang tersimpan tetap bilangan bulat.
