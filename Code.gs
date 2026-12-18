/**
 * ============================================================================
 * APLIKASI KASIR (POS) - MARKET DAY SEKOLAH (BACKEND GOOGLE APPS SCRIPT)
 * ============================================================================
 *
 * PANDUAN SETUP LENGKAP UNTUK PEMULA (IKUTI LANGKAH DEMI LANGKAH):
 *
 * 1. BUAT GOOGLE SPREADSHEET BARU
 *    - Buka https://sheets.google.com dan buat spreadsheet kosong baru.
 *    - Beri nama spreadsheet, misalnya: "Market Day POS".
 *
 * 2. BUKA APPS SCRIPT & TEMPEL KODE (PILIH SALAH SATU OPSI)
 *    - Opsi A (Disarankan, lebih mudah):
 *      Di dalam spreadsheet tersebut, klik menu: Extensions > Apps Script.
 *      Script akan otomatis terikat ke spreadsheet ini, jadi variabel
 *      `SPREADSHEET_ID` di bawah cukup dibiarkan kosong (`""`).
 *    - Opsi B (Proyek Apps Script terpisah):
 *      Buka https://script.google.com lalu buat New project. Salin ID
 *      spreadsheet dari URL Google Sheets Anda:
 *      https://docs.google.com/spreadsheets/d/ID_ADA_DI_SINI/edit
 *      lalu tempelkan ke variabel `SPREADSHEET_ID` di blok KONFIGURASI.
 *    - Hapus seluruh kode bawaan (misalnya `function myFunction() {}`).
 *    - Salin dan tempel seluruh isi file `Code.gs` ini ke editor Apps Script.
 *    - Tekan Ctrl+S (atau klik ikon Save) dan beri nama proyek, misal "Market Day API".
 *
 * 3. JALANKAN FUNGSI `setupSheets` UNTUK MEMBUAT TAB, FORMAT, & DATA CONTOH
 *    - Di toolbar atas editor Apps Script, pada dropdown pemilihan fungsi
 *      (di sebelah tombol Debug/Run), pilih fungsi: `setupSheets`.
 *    - Klik tombol `Run`.
 *    - Saat diminta izin akses (Authorization required), klik `Review permissions`.
 *    - Pilih akun Google Anda.
 *    - Jika muncul peringatan "Google hasn't verified this app":
 *      Klik tulisan `Advanced` (Lanjutan) di kiri bawah -> klik
 *      `Go to Market Day API (unsafe)` -> klik `Allow` (Izinkan).
 *    - Fungsi `setupSheets` akan membuat 5 tab (`Tenant`, `Produk`,
 *      `Transaksi`, `Detail`, `Log`), menerapkan format tabel rapi, rumus
 *      VLOOKUP kolom `nama_tenant` di `Produk`, serta 2 tenant & beberapa
 *      produk contoh bila tab masih kosong. Jika tab `Transaksi` sudah ada
 *      dari versi sebelumnya namun belum memiliki kolom `metode` / `bukti` /
 *      `diubah`, `setupSheets` akan menambahkan kolom tersebut tanpa menghapus
 *      data lama (baris lama otomatis diisi metode `tunai`).
 *    - IZIN GOOGLE DRIVE (`izinkanDrive`): Karena backend menyimpan foto bukti
 *      QRIS ke folder Google Drive (`Bukti Transaksi Market Day`), pilih dan
 *      jalankan fungsi `izinkanDrive` (atau `setupSheets`) di dropdown toolbar
 *      editor Apps Script untuk memicu persetujuan izin akses Drive dan
 *      memastikan folder bukti terbentuk sebelum hari-H, BARU lakukan:
 *      `Deploy > Manage deployments > Edit (ikon pensil) > Version: New version > Deploy`.
 *      Semua foto bukti disimpan PRIVAT di folder Drive Anda (tidak dibagikan
 *      publik) dan hanya dapat dibuka oleh Admin melalui aplikasi web.
 *    - CATATAN MIGRASI DARI VERSI LAMA: Jika spreadsheet Anda masih memakai
 *      struktur kolom master `status` versi lama di `Tenant`/`Produk`, hapus
 *      tab lama tersebut dulu lalu jalankan `setupSheets` lagi. Tab `Tenant`
 *      dan `Produk` yang sudah mengikuti struktur baru tidak diubah isinya.
 *
 * 4. ATUR 3 PASSWORD BERBEDA DI SCRIPT PROPERTIES (WAJIB)
 *    - Klik ikon roda gigi `Project Settings` (Setelan Proyek) di menu kiri.
 *    - Gulir ke bawah ke bagian `Script Properties` -> klik `Add script property`.
 *    - Tambahkan 3 properti berikut satu per satu (perhatikan huruf besarnya):
 *        1) Property: PASS_KASIR1  | Value: (password unik untuk Kasir 1)
 *        2) Property: PASS_KASIR2  | Value: (password unik untuk Kasir 2)
 *        3) Property: PASS_ADMIN   | Value: (password unik untuk Admin)
 *      (Catatan kompatibilitas: jika PASS_KASIR1 / PASS_KASIR2 belum diisi,
 *       server otomatis memakai PASS_IKHWAN / PASS_AKHWAT bila masih ada.)
 *    - PENTING: Ketiga password WAJIB berbeda satu sama lain karena sistem
 *      mengenali peran pengguna langsung dari password yang dimasukkan.
 *      Buat password Admin lebih panjang serta sulit ditebak (min 8 karakter).
 *    - Klik `Save script properties`.
 *
 * 5. DEPLOY SEBAGAI WEB APP
 *    - Klik tombol biru `Deploy` di kanan atas > `New deployment`.
 *    - Klik ikon roda gigi di sebelah "Select type" > pilih `Web app`.
 *    - Isi konfigurasi:
 *        - Description     : Rilis Market Day POS
 *        - Execute as      : Me (email Anda)
 *        - Who has access  : Anyone (WAJIB "Anyone" agar frontend static bisa akses)
 *    - Klik `Deploy`.
 *    - Salin `Web app URL` yang muncul (harus berakhiran `/exec`).
 *    - INGAT: Link deploy (`/exec`) TIDAK diisi di dalam `Code.gs`, melainkan
 *      ditempel di file `js/config.js` pada proyek frontend.
 *
 * 6. TES KONEKSI WEB APP
 *    - Buka tab browser baru, tempel Web app URL tersebut lalu tambahkan
 *      `?action=ping` di bagian paling belakang.
 *      Contoh: https://script.google.com/macros/s/AKfy.../exec?action=ping
 *    - Jika berhasil, browser akan menampilkan teks JSON:
 *      {"ok":true,"data":{"status":"ok",...}}
 *
 * 7. HUBUNGKAN KE FRONTEND (`js/config.js`)
 *    - Buka file `js/config.js` di folder frontend.
 *    - Ganti `"TEMPEL_LINK_DEPLOY_APPS_SCRIPT_DI_SINI"` dengan Web app URL
 *      yang baru saja Anda salin (pastikan tanpa spasi tambahan).
 *
 * 8. PENTING SETIAP KALI MENGUBAH KODE `Code.gs`
 *    - Perubahan kode di editor (termasuk ubah `NAMA_EVENT`) TIDAK otomatis
 *      aktif di URL Web App.
 *    - Setelah menempel kode baru, jalankan satu fungsi (misalnya `setupSheets`)
 *      dari editor dan setujui izin akses Drive (bila diminta), baru lakukan:
 *      `Deploy` > `Manage deployments` > klik ikon pensil (Edit) >
 *      pada dropdown `Version` pilih `New version` > klik `Deploy`.
 *    - URL Web App akan tetap sama, jadi `API_URL` di `js/config.js` tidak perlu diubah lagi.
 *
 * 9. TROUBLESHOOTING SINGKAT
 *    - Error CORS / Failed to fetch di browser:
 *      Pastikan deploy `Who has access` diatur ke `Anyone` (bukan "Only myself"),
 *      dan URL di `js/config.js` berakhiran `/exec` (bukan `/dev`).
 *    - "Script function not found: doPost" / "doGet":
 *      Pastikan seluruh isi `Code.gs` tersalin utuh, tersimpan (Save), dan sudah
 *      di-deploy dengan `New version`.
 *    - Error "Spreadsheet tidak dapat dibuka" / "belum terhubung":
 *      Jika memakai proyek terpisah di script.google.com, pastikan `SPREADSHEET_ID`
 *      sudah diisi dengan benar.
 *    - Error properti password belum diisi / tidak boleh sama:
 *      Periksa `Project Settings > Script Properties`, pastikan `PASS_KASIR1`,
 *      `PASS_KASIR2`, dan `PASS_ADMIN` ketiganya terisi dan nilainya berbeda.
 *    - Data tenant/produk tidak muncul setelah diedit langsung di Sheet:
 *      Backend memakai CacheService agar cepat. Edit lewat aplikasi (atau
 *      jalankan fungsi `hapusCacheMaster` di editor Apps Script).
 *
 * ============================================================================
 */

// ============================================================================
// KONFIGURASI (UBAH SESUAI KEBUTUHAN ACARA ANDA)
// ============================================================================

var SPREADSHEET_ID = "1DJRgkL9Zge8aFOGlIFSBHdphXmK81BDKQbh4SabVMko";   // ID spreadsheet. Ambil dari URL: https://docs.google.com/spreadsheets/d/ID_ADA_DI_SINI/edit . Kosongkan jika script dibuat dari Extensions > Apps Script di dalam spreadsheet itu.
var NAMA_EVENT = "Market Day";   // Nama acara yang tampil di header aplikasi kasir & admin.
var LOGIN_MAX_ATTEMPTS = 10;   // Batas maksimal percobaan password salah secara global sebelum dikunci sementara.
var LOGIN_WINDOW_SECONDS = 300;   // Durasi jendela penguncian login gagal dalam detik (300 detik = 5 menit).

// ============================================================================
// KONSTANTA INTERNAL SISTEM
// ============================================================================

var SHEET_TENANT = 'Tenant';
var SHEET_PRODUK = 'Produk';
var SHEET_TRANSAKSI = 'Transaksi';
var SHEET_DETAIL = 'Detail';
var SHEET_LOG = 'Log';

var HEADERS_TENANT = ['id', 'nama', 'area'];
var HEADERS_PRODUK = ['id', 'id_tenant', 'nama_tenant', 'nama', 'harga', 'ketersediaan'];
var HEADERS_TRANSAKSI = ['no_pesanan', 'waktu', 'kasir', 'metode', 'total', 'bayar', 'kembalian', 'status', 'bukti', 'diubah'];
var HEADERS_DETAIL = ['no_pesanan', 'id_tenant', 'nama_tenant', 'id_produk', 'nama_produk', 'harga', 'qty', 'subtotal'];
var HEADERS_LOG = ['waktu', 'aksi', 'no_pesanan', 'kasir', 'metode', 'total', 'oleh', 'keterangan'];

var PROP_NEXT_TENANT = 'NEXT_TENANT_NO';
var PROP_NEXT_PRODUCT = 'NEXT_PRODUCT_NO';
var PROP_MASTER_VERSION = 'MASTER_VERSION';
var PROP_LAST_ORDER_K1 = 'LAST_ORDER_K1';
var PROP_LAST_ORDER_K2 = 'LAST_ORDER_K2';
var PROP_BUKTI_FOLDER_ID = 'BUKTI_FOLDER_ID';
var BUKTI_FOLDER_NAME = 'Bukti Transaksi Market Day';
var MAX_BUKTI_BYTES = 1048576; // Maksimal 1 MB (1024 * 1024 byte)

var CACHE_MASTER_KEY = 'md_master_data_v3';
var CACHE_MASTER_TTL = 3600; // 1 jam
var TOKEN_TTL_SECONDS = 21600; // 6 jam
var LOCK_TIMEOUT_MS = 10000; // 10 detik
var FORMAT_MAX_ROW = 1000;

/**
 * Mengambil objek Spreadsheet berdasarkan SPREADSHEET_ID atau spreadsheet aktif.
 */
function getSpreadsheet_() {
  var id = String(SPREADSHEET_ID || '').trim();
  var ss = null;
  if (id) {
    try {
      ss = SpreadsheetApp.openById(id);
    } catch (err) {
      throw new Error(
        'Gagal membuka Spreadsheet dengan SPREADSHEET_ID "' + id + '". ' +
        'Periksa apakah ID dari URL Google Sheets sudah benar dan akun Anda memiliki akses edit. (' + err.message + ')'
      );
    }
  } else {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  if (!ss) {
    throw new Error(
      'Spreadsheet tidak ditemukan. Jika script dibuat lewat Extensions > Apps Script di dalam Google Sheets, biarkan SPREADSHEET_ID kosong. ' +
      'Jika dibuat terpisah di script.google.com, isi SPREADSHEET_ID di bagian KONFIGURASI pada Code.gs.'
    );
  }
  return ss;
}

/**
 * Membaca baris 1 dan mengembalikan peta { namaKolom: nomorKolom (1-based) }.
 */
function getColumnMap_(sheet) {
  var lastCol = sheet.getLastColumn();
  if (lastCol <= 0) return {};
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var map = {};
  for (var i = 0; i < headerRow.length; i++) {
    var key = String(headerRow[i] || '').trim();
    if (key) {
      map[key] = i + 1;
    }
  }
  return map;
}

/**
 * Mengubah nomor kolom (1, 2, 3...) menjadi huruf kolom Google Sheets (A, B, C...).
 */
function colToLetter_(colNum) {
  var letter = '';
  var n = colNum;
  while (n > 0) {
    var rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter || 'A';
}

/**
 * Menyusun array satu baris berdasarkan pemetaan nama kolom.
 */
function buildRowByColMap_(colMap, totalCols, record) {
  var row = [];
  for (var c = 0; c < totalCols; c++) {
    row.push('');
  }
  for (var key in record) {
    if (record.hasOwnProperty(key) && colMap[key]) {
      row[colMap[key] - 1] = record[key];
    }
  }
  return row;
}

/**
 * Membangun rumus VLOOKUP untuk kolom nama_tenant pada sheet Produk.
 * Contoh baku: =IFERROR(VLOOKUP(B2,Tenant!$A:$B,2,FALSE),"(tenant tidak ditemukan)")
 */
function buildProductTenantFormula_(rowNum, produkColMap, tenantColMap) {
  var idTenantCol = produkColMap && produkColMap.id_tenant ? colToLetter_(produkColMap.id_tenant) : 'B';
  var tIdCol = tenantColMap && tenantColMap.id ? tenantColMap.id : 1;
  var tNamaCol = tenantColMap && tenantColMap.nama ? tenantColMap.nama : 2;
  var startLetter = colToLetter_(Math.min(tIdCol, tNamaCol));
  var endLetter = colToLetter_(Math.max(tIdCol, tNamaCol));
  var lookupIndex = Math.abs(tNamaCol - tIdCol) + 1;

  if (tIdCol === 1 && tNamaCol === 2) {
    return '=IFERROR(VLOOKUP(' + idTenantCol + rowNum + ',Tenant!$A:$B,2,FALSE),"(tenant tidak ditemukan)")';
  }
  return '=IFERROR(VLOOKUP(' + idTenantCol + rowNum + ',Tenant!$' + startLetter + ':$' + endLetter + ',' + lookupIndex + ',FALSE),"(tenant tidak ditemukan)")';
}

// ============================================================================
// SETUP & PEMFORMATAN GOOGLE SHEETS
// ============================================================================

/**
 * Menyiapkan seluruh tab Google Sheets (4 tab), validasi struktur header,
 * menerapkan pemformatan rapi hingga baris 1000, serta mengisi contoh awal bila kosong.
 * Aman dijalankan ulang: tidak menimpa data yang sudah ada.
 */
function setupSheets() {
  var ss = getSpreadsheet_();

  // 1. Tab Tenant
  var tenantSheet = ensureSheetStructure_(ss, SHEET_TENANT, HEADERS_TENANT);
  if (tenantSheet.getLastRow() <= 1) {
    var tColMap = getColumnMap_(tenantSheet);
    var tCols = Math.max(tenantSheet.getLastColumn(), HEADERS_TENANT.length);
    var contohTenant = [
      buildRowByColMap_(tColMap, tCols, { id: 'T001', nama: 'Kedai Ikhwan Jaya', area: 'ikhwan' }),
      buildRowByColMap_(tColMap, tCols, { id: 'T002', nama: 'Dapur Akhwat Berkah', area: 'akhwat' })
    ];
    tenantSheet.getRange(2, 1, contohTenant.length, tCols).setValues(contohTenant);
  }
  formatSheetAppearance_(tenantSheet, SHEET_TENANT, HEADERS_TENANT);

  // 2. Tab Produk (dibuat setelah Tenant karena memakai rumus VLOOKUP ke Tenant)
  var produkSheet = ensureSheetStructure_(ss, SHEET_PRODUK, HEADERS_PRODUK);
  if (produkSheet.getLastRow() <= 1) {
    var pColMap = getColumnMap_(produkSheet);
    var tMap = getColumnMap_(tenantSheet);
    var pCols = Math.max(produkSheet.getLastColumn(), HEADERS_PRODUK.length);
    var contohProduk = [
      buildRowByColMap_(pColMap, pCols, {
        id: 'P001',
        id_tenant: 'T001',
        nama_tenant: buildProductTenantFormula_(2, pColMap, tMap),
        nama: 'Es Teh Manis',
        harga: 5000,
        ketersediaan: 'tersedia'
      }),
      buildRowByColMap_(pColMap, pCols, {
        id: 'P002',
        id_tenant: 'T001',
        nama_tenant: buildProductTenantFormula_(3, pColMap, tMap),
        nama: 'Nasi Bakar Ayam',
        harga: 15000,
        ketersediaan: 'tersedia'
      }),
      buildRowByColMap_(pColMap, pCols, {
        id: 'P003',
        id_tenant: 'T002',
        nama_tenant: buildProductTenantFormula_(4, pColMap, tMap),
        nama: 'Dimsum Mentai (4 pcs)',
        harga: 12000,
        ketersediaan: 'tersedia'
      }),
      buildRowByColMap_(pColMap, pCols, {
        id: 'P004',
        id_tenant: 'T002',
        nama_tenant: buildProductTenantFormula_(5, pColMap, tMap),
        nama: 'Jus Mangga Segar',
        harga: 8000,
        ketersediaan: 'tersedia'
      })
    ];
    produkSheet.getRange(2, 1, contohProduk.length, pCols).setValues(contohProduk);
  }
  formatSheetAppearance_(produkSheet, SHEET_PRODUK, HEADERS_PRODUK);
  perbaikiRumusProduk();

  // 3. Tab Transaksi
  var txSheet = ensureSheetStructure_(ss, SHEET_TRANSAKSI, HEADERS_TRANSAKSI);
  formatSheetAppearance_(txSheet, SHEET_TRANSAKSI, HEADERS_TRANSAKSI);

  // 4. Tab Detail
  var detailSheet = ensureSheetStructure_(ss, SHEET_DETAIL, HEADERS_DETAIL);
  formatSheetAppearance_(detailSheet, SHEET_DETAIL, HEADERS_DETAIL);

  // 5. Tab Log
  var logSheet = ensureSheetStructure_(ss, SHEET_LOG, HEADERS_LOG);
  formatSheetAppearance_(logSheet, SHEET_LOG, HEADERS_LOG);

  // Pastikan penghitung ID monotonik dan MASTER_VERSION sudah terinisialisasi
  ensureSequenceFloor_(ss, PROP_NEXT_TENANT, 'T');
  ensureSequenceFloor_(ss, PROP_NEXT_PRODUCT, 'P');
  getMasterVersion_();

  hapusCacheMaster();
  Logger.log('Setup dan pemformatan 5 tab selesai.');
}

/**
 * Mengisi ulang rumus nama_tenant pada seluruh baris data yang ada di tab Produk.
 * Aman dijalankan kapan saja (termasuk jika ada baris yang ditambah manual di Sheet).
 */
function perbaikiRumusProduk() {
  var ss = getSpreadsheet_();
  var produkSheet = ss.getSheetByName(SHEET_PRODUK);
  var tenantSheet = ss.getSheetByName(SHEET_TENANT);
  if (!produkSheet || !tenantSheet) return;

  var lastRow = produkSheet.getLastRow();
  if (lastRow <= 1) return;

  var pColMap = getColumnMap_(produkSheet);
  var tColMap = getColumnMap_(tenantSheet);
  if (!pColMap.nama_tenant || !pColMap.id_tenant) return;

  var formulas = [];
  for (var r = 2; r <= lastRow; r++) {
    formulas.push([buildProductTenantFormula_(r, pColMap, tColMap)]);
  }
  produkSheet.getRange(2, pColMap.nama_tenant, formulas.length, 1).setValues(formulas);
}

/**
 * Memastikan sheet tersedia dan memvalidasi header terhadap struktur baru.
 * Khusus tab Transaksi: jika kolom dasar lengkap namun belum punya kolom `metode`
 * atau `bukti`, kolom tersebut ditambahkan tanpa menghapus data lama (baris lama diisi "tunai").
 * Jika terdeteksi header struktur lama lainnya, menghentikan proses tanpa menimpa data.
 */
function ensureSheetStructure_(ss, name, expectedHeaders) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    return sheet;
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    return sheet;
  }

  var lastCol = Math.max(sheet.getLastColumn(), expectedHeaders.length);
  var firstRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var existingTrimmed = [];
  for (var i = 0; i < firstRow.length; i++) {
    var cellVal = String(firstRow[i] || '').trim();
    if (cellVal) existingTrimmed.push(cellVal);
  }

  if (existingTrimmed.length === 0) {
    sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    return sheet;
  }

  var colMap = getColumnMap_(sheet);

  // Migrasi aman tab Produk yang sudah ada: tambahkan kolom ketersediaan bila belum ada
  if (name === SHEET_PRODUK) {
    var baseProdHeaders = ['id', 'id_tenant', 'nama_tenant', 'nama', 'harga'];
    var hasAllProdBase = baseProdHeaders.every(function (h) {
      return Boolean(colMap[h]);
    });
    var allProdAllowed = existingTrimmed.every(function (h) {
      return expectedHeaders.indexOf(h) !== -1;
    });
    if (hasAllProdBase && allProdAllowed) {
      ensureProdukAvailabilityCol_(sheet);
      return sheet;
    }
  }

  // Migrasi aman tab Transaksi lama: tambahkan kolom metode / bukti / diubah bila belum ada
  if (name === SHEET_TRANSAKSI) {
    var baseTxHeaders = ['no_pesanan', 'waktu', 'kasir', 'total', 'bayar', 'kembalian', 'status'];
    var hasAllBase = baseTxHeaders.every(function (h) {
      return Boolean(colMap[h]);
    });
    var allAllowed = existingTrimmed.every(function (h) {
      return expectedHeaders.indexOf(h) !== -1;
    });
    if (hasAllBase && allAllowed) {
      var curLastCol = sheet.getLastColumn();
      var dataRows = sheet.getLastRow() - 1;
      if (!colMap.metode) {
        curLastCol += 1;
        sheet.getRange(1, curLastCol).setValue('metode');
        if (dataRows > 0) {
          var tunaiFill = [];
          for (var tf = 0; tf < dataRows; tf++) {
            tunaiFill.push(['tunai']);
          }
          sheet.getRange(2, curLastCol, dataRows, 1).setValues(tunaiFill);
        }
      }
      if (!colMap.bukti) {
        curLastCol += 1;
        sheet.getRange(1, curLastCol).setValue('bukti');
      }
      if (!colMap.diubah) {
        curLastCol += 1;
        sheet.getRange(1, curLastCol).setValue('diubah');
      }
      return sheet;
    }
  }

  // Pastikan seluruh kolom wajib ada di baris 1 dan jumlah kolom sesuai
  var allExpectedPresent = expectedHeaders.every(function (h) {
    return Boolean(colMap[h]);
  });

  if (!allExpectedPresent || existingTrimmed.length !== expectedHeaders.length) {
    throw new Error('Struktur tab ' + name + ' lama terdeteksi. Hapus tab ini lalu jalankan setupSheets lagi.');
  }

  return sheet;
}

/**
 * Menerapkan pemformatan visual seragam (header, banding, border, lebar kolom,
 * format angka, validasi data, warna tab) tanpa mengubah getLastRow().
 */
function formatSheetAppearance_(sheet, sheetName, expectedHeaders) {
  var colMap = getColumnMap_(sheet);
  var numCols = Math.max(sheet.getLastColumn(), expectedHeaders.length);
  var dataRowCount = FORMAT_MAX_ROW - 1;

  // Warna tab
  var tabColor = '#27364F';
  if (sheetName === SHEET_TENANT || sheetName === SHEET_PRODUK) {
    tabColor = '#0F5C4D';
  } else if (sheetName === SHEET_LOG) {
    tabColor = '#52615C';
  }
  sheet.setTabColor(tabColor);

  // Hapus banding lama agar tidak menumpuk saat dijalankan ulang
  var bandings = sheet.getBandings();
  for (var b = 0; b < bandings.length; b++) {
    bandings[b].remove();
  }

  // Terapkan banding berselang-seling hingga baris 1000
  var fullRange = sheet.getRange(1, 1, FORMAT_MAX_ROW, numCols);
  var banding = fullRange.applyRowBanding();
  banding.setHeaderRowColor('#0F5C4D');
  banding.setFirstRowColor('#FFFFFF');
  banding.setSecondRowColor('#F1F5F3');

  // Border tipis abu dan rata vertikal tengah di seluruh tabel
  fullRange
    .setBorder(true, true, true, true, true, true, '#D5DDD9', SpreadsheetApp.BorderStyle.SOLID)
    .setVerticalAlignment('middle');

  // Format header baris 1
  sheet.getRange(1, 1, 1, numCols)
    .setBackground('#0F5C4D')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 32);
  sheet.setFrozenRows(1);

  // Lebar kolom & perataan horizontal per jenis kolom
  var widths = {
    id: 70,
    id_tenant: 85,
    id_produk: 85,
    nama: 220,
    nama_tenant: 220,
    nama_produk: 220,
    area: 90,
    kasir: 90,
    metode: 85,
    status: 90,
    ketersediaan: 105,
    bukti: 260,
    diubah: 210,
    no_pesanan: 110,
    waktu: 160,
    aksi: 130,
    oleh: 90,
    keterangan: 320,
    harga: 115,
    total: 115,
    bayar: 115,
    kembalian: 115,
    subtotal: 115,
    qty: 70
  };

  for (var colKey in colMap) {
    if (!colMap.hasOwnProperty(colKey)) continue;
    var cIdx = colMap[colKey];
    if (widths[colKey]) {
      sheet.setColumnWidth(cIdx, widths[colKey]);
    }
    var dataColRange = sheet.getRange(2, cIdx, dataRowCount, 1);

    if (colKey === 'id' || colKey === 'id_tenant' || colKey === 'id_produk' || colKey === 'area' || colKey === 'kasir' || colKey === 'metode' || colKey === 'status' || colKey === 'ketersediaan' || colKey === 'no_pesanan' || colKey === 'waktu' || colKey === 'aksi' || colKey === 'oleh') {
      dataColRange.setHorizontalAlignment('center');
    } else if (colKey === 'harga' || colKey === 'total' || colKey === 'bayar' || colKey === 'kembalian' || colKey === 'subtotal') {
      dataColRange.setHorizontalAlignment('right').setNumberFormat('"Rp"#,##0');
    } else if (colKey === 'qty') {
      dataColRange.setHorizontalAlignment('right').setNumberFormat('0');
    } else {
      dataColRange.setHorizontalAlignment('left');
    }
  }

  // Validasi data (dropdown & angka >= 0)
  if (sheetName === SHEET_TENANT && colMap.area) {
    var areaRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['ikhwan', 'akhwat'], true)
      .setAllowInvalid(false)
      .build();
    sheet.getRange(2, colMap.area, dataRowCount, 1).setDataValidation(areaRule);
  }

  if (sheetName === SHEET_PRODUK) {
    if (colMap.harga) {
      var hargaRule = SpreadsheetApp.newDataValidation()
        .requireNumberGreaterThanOrEqualTo(0)
        .setAllowInvalid(false)
        .build();
      sheet.getRange(2, colMap.harga, dataRowCount, 1).setDataValidation(hargaRule);
    }
    if (colMap.ketersediaan) {
      var availRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(['tersedia', 'habis'], true)
        .setAllowInvalid(false)
        .build();
      sheet.getRange(2, colMap.ketersediaan, dataRowCount, 1).setDataValidation(availRule);
    }
    if (colMap.nama_tenant) {
      sheet.getRange(1, colMap.nama_tenant).setNote('Otomatis dari tab Tenant, jangan diubah manual');
      sheet.getRange(2, colMap.nama_tenant, dataRowCount, 1)
        .setBackground('#F1F3F5')
        .setFontColor('#52606D')
        .setFontStyle('italic');

      var protections = sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE);
      for (var pr = 0; pr < protections.length; pr++) {
        if (protections[pr].getDescription() === 'Kolom nama_tenant otomatis') {
          protections[pr].remove();
        }
      }
      sheet.getRange(1, colMap.nama_tenant, FORMAT_MAX_ROW, 1)
        .protect()
        .setDescription('Kolom nama_tenant otomatis')
        .setWarningOnly(true);
    }
  }

  if (sheetName === SHEET_TRANSAKSI) {
    if (colMap.kasir) {
      var kasirRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(['kasir1', 'kasir2'], true)
        .setAllowInvalid(false)
        .build();
      sheet.getRange(2, colMap.kasir, dataRowCount, 1).setDataValidation(kasirRule);
    }
    if (colMap.metode) {
      var metodeRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(['tunai', 'qris'], true)
        .setAllowInvalid(false)
        .build();
      sheet.getRange(2, colMap.metode, dataRowCount, 1).setDataValidation(metodeRule);
    }
    if (colMap.status) {
      var txStatusRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(['aktif', 'batal'], true)
        .setAllowInvalid(false)
        .build();
      sheet.getRange(2, colMap.status, dataRowCount, 1).setDataValidation(txStatusRule);

      // Format kondisional baris "batal" teks abu & tercoret
      sheet.clearConditionalFormatRules();
      var statusLetter = colToLetter_(colMap.status);
      var batalRule = SpreadsheetApp.newConditionalFormatRule()
        .whenFormulaSatisfied('=$' + statusLetter + '2="batal"')
        .setFontColor('#8C9691')
        .setStrikethrough(true)
        .setRanges([sheet.getRange(2, 1, dataRowCount, numCols)])
        .build();
      sheet.setConditionalFormatRules([batalRule]);
    }
  }

  if (sheetName === SHEET_LOG && colMap.kasir) {
    var logKasirRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['kasir1', 'kasir2'], true)
      .setAllowInvalid(false)
      .build();
    sheet.getRange(2, colMap.kasir, dataRowCount, 1).setDataValidation(logKasirRule);
  }
}

/**
 * Fungsi bantu manual untuk memicu persetujuan izin Google Drive dan
 * memastikan folder bukti transaksi sudah terbentuk sebelum acara.
 */
function izinkanDrive() {
  var folder = getOrCreateBuktiFolder_();
  var url = typeof folder.getUrl === 'function' ? folder.getUrl() : ('https://drive.google.com/drive/folders/' + folder.getId());
  Logger.log('Folder bukti siap: ' + url);
  return url;
}

/**
 * Fungsi bantu manual untuk menghapus cache master data jika mengedit Sheet langsung.
 */
function hapusCacheMaster() {
  CacheService.getScriptCache().remove(CACHE_MASTER_KEY);
}

// ============================================================================
// ENDPOINT HTTP (doGet & doPost)
// ============================================================================

function doGet(e) {
  try {
    var action = e && e.parameter ? String(e.parameter.action || '') : '';
    if (action === 'ping') {
      return jsonOk_({
        status: 'ok',
        waktu: formatTimestamp_(new Date())
      });
    }
    return jsonError_('Endpoint GET hanya mendukung ?action=ping.');
  } catch (err) {
    return jsonError_('Terjadi kesalahan server: ' + err.message);
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonError_('Body permintaan kosong.');
    }

    var body;
    try {
      body = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return jsonError_('Format JSON tidak valid.');
    }

    var action = String(body.action || '').trim();
    var payload = body.payload || {};
    var token = String(body.token || '').trim();

    if (!action) {
      return jsonError_('Parameter action wajib diisi.');
    }

    if (action === 'ping') {
      return jsonOk_({
        status: 'ok',
        waktu: formatTimestamp_(new Date())
      });
    }

    if (action === 'login') {
      return handleLogin_(payload);
    }

    var session = validateToken_(token);
    if (!session) {
      return jsonError_('Sesi login tidak valid atau telah kedaluwarsa. Silakan login ulang.');
    }

    switch (action) {
      case 'logout':
        return handleLogout_(token);
      case 'bootstrap':
        return handleBootstrap_(session);
      case 'getMaster':
        return handleGetMaster_(session, payload);
      case 'saveTransaction':
        return handleSaveTransaction_(session, payload);
      case 'getRiwayat':
        return handleGetRiwayat_(session);
      case 'updateTransaction':
        return handleUpdateTransaction_(session, payload);
      case 'uploadBukti':
        return handleUploadBukti_(session, payload);
      case 'getBukti':
        return handleGetBukti_(session, payload);
      case 'saveTenant':
        return handleSaveTenant_(session, payload);
      case 'saveProduct':
        return handleSaveProduct_(session, payload);
      case 'toggleProductStatus':
        return handleToggleProductStatus_(session, payload);
      case 'deleteProduct':
        return handleDeleteProduct_(session, payload);
      case 'deleteTenant':
        return handleDeleteTenant_(session, payload);
      case 'getAdminData':
        return handleGetAdminData_(session);
      case 'cancelTransaction':
        return handleCancelTransaction_(session, payload);
      case 'restoreTransaction':
        return handleRestoreTransaction_(session, payload);
      case 'deleteTransaction':
        return handleDeleteTransaction_(session, payload);
      case 'deleteCancelledTransactions':
        return handleDeleteCancelledTransactions_(session, payload);
      case 'resetData':
        return handleResetData_(session, payload);
      default:
        return jsonError_('Aksi tidak dikenali: ' + action);
    }
  } catch (err) {
    return jsonError_(err && err.message ? err.message : 'Terjadi kesalahan internal server.');
  }
}

// ============================================================================
// OTENTIKASI & KEAMANAN SESI
// ============================================================================

function constantTimeEquals_(a, b) {
  var strA = String(a || '');
  var strB = String(b || '');
  var maxLen = Math.max(strA.length, strB.length);
  var diff = strA.length ^ strB.length;
  for (var i = 0; i < maxLen; i++) {
    var ca = i < strA.length ? strA.charCodeAt(i) : 0;
    var cb = i < strB.length ? strB.charCodeAt(i) : 0;
    diff |= (ca ^ cb);
  }
  return diff === 0 && maxLen > 0;
}

function handleLogin_(payload) {
  var password = String(payload && payload.password ? payload.password : '');
  if (!password) {
    return jsonError_('Password wajib diisi.');
  }

  var cache = CacheService.getScriptCache();
  var failKey = 'login_fail_global';
  var failDataRaw = cache.get(failKey);
  var now = Date.now();
  var failData = { count: 0, resetAt: now + LOGIN_WINDOW_SECONDS * 1000 };

  if (failDataRaw) {
    try {
      var parsed = JSON.parse(failDataRaw);
      if (parsed && parsed.resetAt && now < parsed.resetAt) {
        failData = parsed;
      }
    } catch (ignore) {}
  }

  if (failData.count >= LOGIN_MAX_ATTEMPTS && now < failData.resetAt) {
    var sisaDetik = Math.ceil((failData.resetAt - now) / 1000);
    var sisaMenit = Math.ceil(sisaDetik / 60);
    return jsonError_(
      'Terlalu banyak percobaan login gagal. Silakan tunggu sekitar ' +
      sisaMenit + ' menit (' + sisaDetik + ' detik) sebelum mencoba lagi.'
    );
  }

  var props = PropertiesService.getScriptProperties();
  var passKasir1 = props.getProperty('PASS_KASIR1') || props.getProperty('PASS_IKHWAN');
  var passKasir2 = props.getProperty('PASS_KASIR2') || props.getProperty('PASS_AKHWAT');
  var passAdmin = props.getProperty('PASS_ADMIN');

  var missingProps = [];
  if (!passKasir1) missingProps.push('PASS_KASIR1');
  if (!passKasir2) missingProps.push('PASS_KASIR2');
  if (!passAdmin) missingProps.push('PASS_ADMIN');

  if (missingProps.length > 0) {
    return jsonError_(
      'Konfigurasi password belum lengkap di Script Properties. Properti yang belum diisi: ' +
      missingProps.join(', ') + '.'
    );
  }

  var same12 = constantTimeEquals_(passKasir1, passKasir2);
  var same1Ad = constantTimeEquals_(passKasir1, passAdmin);
  var same2Ad = constantTimeEquals_(passKasir2, passAdmin);
  if (same12 || same1Ad || same2Ad) {
    return jsonError_('Password Kasir 1/Kasir 2/Admin tidak boleh sama, periksa Script Properties');
  }

  var matchKasir1 = constantTimeEquals_(password, passKasir1);
  var matchKasir2 = constantTimeEquals_(password, passKasir2);
  var matchAdmin = constantTimeEquals_(password, passAdmin);

  var role = '';
  if (matchKasir1) role = 'kasir1';
  if (matchKasir2) role = 'kasir2';
  if (matchAdmin) role = 'admin';

  if (!role) {
    failData.count = (failData.count || 0) + 1;
    if (!failData.resetAt || now >= failData.resetAt) {
      failData.resetAt = now + LOGIN_WINDOW_SECONDS * 1000;
    }
    var ttl = Math.max(1, Math.ceil((failData.resetAt - now) / 1000));
    cache.put(failKey, JSON.stringify(failData), ttl);

    var sisaCoba = LOGIN_MAX_ATTEMPTS - failData.count;
    if (sisaCoba <= 0) {
      var lockMenit = Math.ceil(LOGIN_WINDOW_SECONDS / 60);
      return jsonError_(
        'Password salah. Batas ' + LOGIN_MAX_ATTEMPTS +
        ' kali percobaan tercapai, silakan coba lagi dalam ' + lockMenit + ' menit.'
      );
    }
    return jsonError_('Password salah. Sisa percobaan: ' + sisaCoba + ' kali.');
  }

  cache.remove(failKey);
  var token = Utilities.getUuid() + '-' + Utilities.getUuid();
  var sessionObj = {
    role: role,
    createdAt: formatTimestamp_(new Date())
  };
  cache.put('token_' + token, JSON.stringify(sessionObj), TOKEN_TTL_SECONDS);

  var bootstrapData = buildBootstrapPayload_(role);
  bootstrapData.token = token;
  bootstrapData.role = role;

  return jsonOk_(bootstrapData);
}

function handleLogout_(token) {
  if (token) {
    CacheService.getScriptCache().remove('token_' + token);
  }
  return jsonOk_({ loggedOut: true });
}

function handleBootstrap_(session) {
  var data = buildBootstrapPayload_(session.role);
  data.role = session.role;
  return jsonOk_(data);
}

function validateToken_(token) {
  if (!token || token.length < 20) return null;
  var raw = CacheService.getScriptCache().get('token_' + token);
  if (!raw) return null;
  try {
    var session = JSON.parse(raw);
    if (!session || (session.role !== 'kasir1' && session.role !== 'kasir2' && session.role !== 'admin')) {
      return null;
    }
    return session;
  } catch (e) {
    return null;
  }
}

function assertRole_(session, allowedRoles) {
  if (!session || allowedRoles.indexOf(session.role) === -1) {
    throw new Error('Akses ditolak: Anda tidak memiliki izin untuk melakukan aksi ini.');
  }
}

// ============================================================================
// PEMBACAAN DATA BERDASARKAN PEMETAAN HEADER & CACHE MASTER
// ============================================================================

function getAppConfig_() {
  return {
    nama_event: String(NAMA_EVENT || 'Market Day').trim() || 'Market Day'
  };
}

function normalizeAvailability_(rawVal) {
  return String(rawVal || '').trim().toLowerCase() === 'habis' ? 'habis' : 'tersedia';
}

function ensureProdukAvailabilityCol_(sheet) {
  if (!sheet) return {};
  var colMap = getColumnMap_(sheet);
  if (colMap.ketersediaan) return colMap;
  var curLastCol = Math.max(sheet.getLastColumn(), 5);
  var newCol = curLastCol + 1;
  sheet.getRange(1, newCol).setValue('ketersediaan');
  var dataRows = sheet.getLastRow() - 1;
  if (dataRows > 0) {
    var fill = [];
    for (var i = 0; i < dataRows; i++) {
      fill.push(['tersedia']);
    }
    sheet.getRange(2, newCol, dataRows, 1).setValues(fill);
  }
  return getColumnMap_(sheet);
}

function getMasterVersion_() {
  var props = PropertiesService.getScriptProperties();
  var raw = props.getProperty(PROP_MASTER_VERSION);
  var ver = parseInt(raw, 10);
  if (isNaN(ver) || ver < 1) {
    ver = 1;
    props.setProperty(PROP_MASTER_VERSION, '1');
  }
  return ver;
}

function bumpMasterVersion_() {
  var props = PropertiesService.getScriptProperties();
  var nextVer = getMasterVersion_() + 1;
  props.setProperty(PROP_MASTER_VERSION, String(nextVer));
  return nextVer;
}

function getMasterData_() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get(CACHE_MASTER_KEY);
  if (cached) {
    try {
      var parsedMaster = JSON.parse(cached);
      parsedMaster.config = getAppConfig_();
      return parsedMaster;
    } catch (e) {
      cache.remove(CACHE_MASTER_KEY);
    }
  }

  var ss = getSpreadsheet_();
  var tenants = readTenants_(ss);
  var products = readProducts_(ss);

  var masterToCache = {
    tenants: tenants,
    products: products
  };

  try {
    var serialized = JSON.stringify(masterToCache);
    if (serialized.length < 95000) {
      cache.put(CACHE_MASTER_KEY, serialized, CACHE_MASTER_TTL);
    }
  } catch (ignore) {}

  return {
    tenants: tenants,
    products: products,
    config: getAppConfig_()
  };
}

function readTenants_(ss) {
  var sheet = ss.getSheetByName(SHEET_TENANT);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var colMap = getColumnMap_(sheet);
  var lastCol = sheet.getLastColumn();
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getValues();
  var list = [];

  var cId = (colMap.id || 1) - 1;
  var cNama = (colMap.nama || 2) - 1;
  var cArea = (colMap.area || 3) - 1;

  for (var i = 0; i < rows.length; i++) {
    var id = String(rows[i][cId] || '').trim();
    if (!id) continue;
    list.push({
      id: id,
      nama: String(rows[i][cNama] || '').trim(),
      area: String(rows[i][cArea] || '').trim().toLowerCase(),
      _row: i + 2
    });
  }
  return list;
}

function readProducts_(ss) {
  var sheet = ss.getSheetByName(SHEET_PRODUK);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var colMap = getColumnMap_(sheet);
  var lastCol = sheet.getLastColumn();
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getValues();
  var list = [];

  var cId = (colMap.id || 1) - 1;
  var cTenant = (colMap.id_tenant || 2) - 1;
  var cNama = (colMap.nama || 4) - 1;
  var cHarga = (colMap.harga || 5) - 1;
  var cAvail = colMap.ketersediaan ? colMap.ketersediaan - 1 : -1;

  for (var i = 0; i < rows.length; i++) {
    var id = String(rows[i][cId] || '').trim();
    if (!id) continue;
    list.push({
      id: id,
      id_tenant: String(rows[i][cTenant] || '').trim(),
      nama: String(rows[i][cNama] || '').trim(),
      harga: Math.round(Number(rows[i][cHarga]) || 0),
      ketersediaan: cAvail >= 0 ? normalizeAvailability_(rows[i][cAvail]) : 'tersedia',
      _row: i + 2
    });
  }
  return list;
}

/**
 * Mengembalikan label tampilan baku untuk setiap peran pengguna.
 */
function getRoleLabel_(role) {
  if (role === 'kasir1') return 'Kasir 1';
  if (role === 'kasir2') return 'Kasir 2';
  if (role === 'admin') return 'Admin';
  return String(role || '');
}

/**
 * Mengembalikan awalan nomor pesanan per kasir ('K1-' atau 'K2-').
 */
function getOrderPrefix_(role) {
  if (role === 'kasir1') return 'K1-';
  if (role === 'kasir2') return 'K2-';
  return '';
}

/**
 * Menyusun data awal sesuai peran pengguna.
 * Untuk kasir: mengirimkan SEMUA tenant & produk (kedua area).
 */
function buildBootstrapPayload_(role) {
  var master = getMasterData_();

  if (role === 'admin') {
    return computeAdminData_(master);
  }

  var allTenants = [];
  for (var i = 0; i < master.tenants.length; i++) {
    var t = master.tenants[i];
    allTenants.push({
      id: t.id,
      nama: t.nama,
      area: t.area
    });
  }

  var allProducts = [];
  for (var j = 0; j < master.products.length; j++) {
    var p = master.products[j];
    allProducts.push({
      id: p.id,
      id_tenant: p.id_tenant,
      nama: p.nama,
      harga: p.harga,
      ketersediaan: p.ketersediaan || 'tersedia'
    });
  }

  var ss = getSpreadsheet_();
  var cashierStats = getCashierStatsAndRecent_(ss, role);

  return {
    config: master.config,
    masterVersion: getMasterVersion_(),
    tenants: allTenants,
    products: allProducts,
    lastOrderNumber: cashierStats.lastOrderNumber,
    cashierSummary: cashierStats.summary,
    recentTransactions: cashierStats.recentTransactions
  };
}

/**
 * Mengembalikan data master (tenant & produk) terbaru beserta versi MASTER_VERSION.
 * Jika parameter payload.version sama dengan MASTER_VERSION saat ini, langsung
 * mengembalikan { changed: false, version } tanpa membaca Sheet.
 */
function handleGetMaster_(session, payload) {
  assertRole_(session, ['kasir1', 'kasir2', 'admin']);

  var currentVersion = getMasterVersion_();
  var hasClientVer =
    payload &&
    payload.version !== undefined &&
    payload.version !== null &&
    payload.version !== '';
  var clientVersion = hasClientVer ? Number(payload.version) : -1;

  if (hasClientVer && isFinite(clientVersion) && Math.floor(clientVersion) === clientVersion && clientVersion === currentVersion) {
    return jsonOk_({
      changed: false,
      version: currentVersion
    });
  }

  var master = getMasterData_();
  var tenants = [];
  for (var i = 0; i < master.tenants.length; i++) {
    var t = master.tenants[i];
    tenants.push({
      id: t.id,
      nama: t.nama,
      area: t.area
    });
  }

  var products = [];
  for (var j = 0; j < master.products.length; j++) {
    var p = master.products[j];
    products.push({
      id: p.id,
      id_tenant: p.id_tenant,
      nama: p.nama,
      harga: p.harga,
      ketersediaan: p.ketersediaan || 'tersedia'
    });
  }

  return jsonOk_({
    changed: true,
    version: currentVersion,
    config: master.config,
    tenants: tenants,
    products: products
  });
}

function getOrderPropKey_(role) {
  return role === 'kasir1' ? PROP_LAST_ORDER_K1 : PROP_LAST_ORDER_K2;
}

function extractOrderNumber_(noPesanan, prefix) {
  var s = String(noPesanan || '').trim();
  if (s.indexOf(prefix) !== 0) return 0;
  var numPart = parseInt(s.substring(prefix.length), 10);
  return !isNaN(numPart) && numPart > 0 ? numPart : 0;
}

function updateLastOrderProp_(role, orderNum) {
  if (!orderNum || orderNum <= 0) return;
  var propKey = getOrderPropKey_(role);
  var props = PropertiesService.getScriptProperties();
  var current = parseInt(props.getProperty(propKey), 10);
  if (isNaN(current) || current < 0) current = 0;
  if (orderNum > current) {
    props.setProperty(propKey, String(orderNum));
  }
}

/**
 * Membaca transaksi milik kasir tertentu (diurutkan terbaru lebih dulu), rincian Detail,
 * nomor pesanan terakhir (maks antara Transaksi & Script Properties), serta ringkasan aktif.
 */
function readCashierTransactionsAndSummary_(ss, role, limitCount) {
  var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
  var detailSheet = ss.getSheetByName(SHEET_DETAIL);
  var prefix = getOrderPrefix_(role);

  var lastOrderNumber = 0;
  var propVal = parseInt(PropertiesService.getScriptProperties().getProperty(getOrderPropKey_(role)), 10);
  if (!isNaN(propVal) && propVal > lastOrderNumber) {
    lastOrderNumber = propVal;
  }
  var jumlahPesanan = 0;
  var totalTunai = 0;
  var totalQris = 0;
  var ownTransactions = [];

  if (txSheet && txSheet.getLastRow() > 1) {
    var txCol = getColumnMap_(txSheet);
    var txRows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var cNo = (txCol.no_pesanan || 1) - 1;
    var cWaktu = (txCol.waktu || 2) - 1;
    var cKasir = (txCol.kasir || 3) - 1;
    var cMetode = txCol.metode ? txCol.metode - 1 : -1;
    var cTotal = (txCol.total || 5) - 1;
    var cBayar = (txCol.bayar || 6) - 1;
    var cKembali = (txCol.kembalian || 7) - 1;
    var cStatus = (txCol.status || 8) - 1;
    var cBukti = txCol.bukti ? txCol.bukti - 1 : -1;
    var cDiubah = txCol.diubah ? txCol.diubah - 1 : -1;

    for (var i = 0; i < txRows.length; i++) {
      var noPesanan = String(txRows[i][cNo] || '').trim();
      if (!noPesanan) continue;

      var numPart = extractOrderNumber_(noPesanan, prefix);
      if (numPart > lastOrderNumber) {
        lastOrderNumber = numPart;
      }

      var kasir = String(txRows[i][cKasir] || '').trim().toLowerCase();
      var txMetode = cMetode >= 0 ? (String(txRows[i][cMetode] || '').trim().toLowerCase() || 'tunai') : 'tunai';
      if (txMetode !== 'tunai' && txMetode !== 'qris') txMetode = 'tunai';
      var txStatus = String(txRows[i][cStatus] || '').trim().toLowerCase() || 'aktif';
      var total = Math.round(Number(txRows[i][cTotal]) || 0);
      var bayar = Math.round(Number(txRows[i][cBayar]) || 0);
      var kembalian = Math.round(Number(txRows[i][cKembali]) || 0);
      var waktu = formatCellTime_(txRows[i][cWaktu]);
      var bukti = cBukti >= 0 ? String(txRows[i][cBukti] || '').trim() : '';
      var diubah = cDiubah >= 0 ? String(txRows[i][cDiubah] || '').trim() : '';

      if (kasir === role) {
        if (txStatus === 'aktif') {
          jumlahPesanan += 1;
          if (txMetode === 'qris') {
            totalQris += total;
          } else {
            totalTunai += total;
          }
        }
        ownTransactions.push({
          no_pesanan: noPesanan,
          waktu: waktu,
          kasir: kasir,
          metode: txMetode,
          total: total,
          bayar: bayar,
          kembalian: kembalian,
          status: txStatus,
          bukti: Boolean(bukti),
          diubah: diubah,
          items: []
        });
      }
    }
  }

  var selected = limitCount > 0 ? ownTransactions.slice(-limitCount).reverse() : ownTransactions.reverse();
  if (selected.length > 0 && detailSheet && detailSheet.getLastRow() > 1) {
    var txByNo = {};
    for (var r = 0; r < selected.length; r++) {
      txByNo[selected[r].no_pesanan] = selected[r];
    }
    var dCol = getColumnMap_(detailSheet);
    var detailRows = detailSheet.getRange(2, 1, detailSheet.getLastRow() - 1, detailSheet.getLastColumn()).getValues();
    var cdNo = (dCol.no_pesanan || 1) - 1;
    var cdTenant = (dCol.id_tenant || 2) - 1;
    var cdNamaTenant = (dCol.nama_tenant || 3) - 1;
    var cdProd = (dCol.id_produk || 4) - 1;
    var cdNamaProd = (dCol.nama_produk || 5) - 1;
    var cdHarga = (dCol.harga || 6) - 1;
    var cdQty = (dCol.qty || 7) - 1;
    var cdSub = (dCol.subtotal || 8) - 1;

    for (var d = 0; d < detailRows.length; d++) {
      var dNo = String(detailRows[d][cdNo] || '').trim();
      if (txByNo[dNo]) {
        txByNo[dNo].items.push({
          id_tenant: String(detailRows[d][cdTenant] || '').trim(),
          nama_tenant: String(detailRows[d][cdNamaTenant] || '').trim(),
          id_produk: String(detailRows[d][cdProd] || '').trim(),
          nama_produk: String(detailRows[d][cdNamaProd] || '').trim(),
          harga: Math.round(Number(detailRows[d][cdHarga]) || 0),
          qty: Math.round(Number(detailRows[d][cdQty]) || 0),
          subtotal: Math.round(Number(detailRows[d][cdSub]) || 0)
        });
      }
    }
  }

  return {
    lastOrderNumber: lastOrderNumber,
    summary: {
      jumlahPesanan: jumlahPesanan,
      totalUang: totalTunai,
      totalTunai: totalTunai,
      totalQris: totalQris
    },
    transactions: selected
  };
}

/**
 * Menghitung nomor pesanan terakhir, ringkasan kasir, dan maks 10 pesanan terakhir milik kasir.
 */
function getCashierStatsAndRecent_(ss, role) {
  var res = readCashierTransactionsAndSummary_(ss, role, 10);
  return {
    lastOrderNumber: res.lastOrderNumber,
    summary: res.summary,
    recentTransactions: res.transactions
  };
}

/**
 * Mengembalikan seluruh riwayat transaksi milik kasir pemanggil (hanya kasir1/kasir2).
 */
function handleGetRiwayat_(session) {
  assertRole_(session, ['kasir1', 'kasir2']);
  var ss = getSpreadsheet_();
  var res = readCashierTransactionsAndSummary_(ss, session.role, 0);
  return jsonOk_({
    transactions: res.transactions,
    summary: res.summary
  });
}

// ============================================================================
// TRANSAKSI KASIR (IDEMPOTEN, VALIDASI HARGA DI SERVER, LOCK + BATCH WRITE)
// ============================================================================

function handleSaveTransaction_(session, payload) {
  assertRole_(session, ['kasir1', 'kasir2']);

  var role = session.role;
  var expectedPrefix = getOrderPrefix_(role);
  var noPesanan = sanitizeText_(payload.no_pesanan, 30);

  if (!noPesanan || noPesanan.indexOf(expectedPrefix) !== 0) {
    return jsonError_('Nomor pesanan tidak valid untuk ' + getRoleLabel_(role) + '.');
  }
  if (!/^K[12]-\d{3,}$/.test(noPesanan)) {
    return jsonError_('Format nomor pesanan harus seperti ' + expectedPrefix + '001.');
  }

  var rawMetode = payload.metode === undefined || payload.metode === null || payload.metode === ''
    ? 'tunai'
    : payload.metode;
  var metode = String(rawMetode).trim().toLowerCase();
  if (metode !== 'tunai' && metode !== 'qris') {
    return jsonError_('Metode pembayaran harus "tunai" atau "qris".');
  }

  var rawItems = payload.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return jsonError_('Keranjang pesanan kosong.');
  }
  if (rawItems.length > 100) {
    return jsonError_('Jumlah jenis item dalam satu transaksi terlalu banyak.');
  }

  var bayarInput = Number(payload.bayar);
  if (metode === 'tunai') {
    if (!isFinite(bayarInput) || Math.floor(bayarInput) !== bayarInput || bayarInput < 0 || bayarInput > 1000000000) {
      return jsonError_('Nominal uang diterima harus berupa bilangan bulat Rupiah yang valid.');
    }
  }

  var master = getMasterData_();

  var tenantMap = {};
  for (var t = 0; t < master.tenants.length; t++) {
    tenantMap[master.tenants[t].id] = master.tenants[t];
  }

  var productMap = {};
  for (var p = 0; p < master.products.length; p++) {
    productMap[master.products[p].id] = master.products[p];
  }

  var mergedQty = {};
  var orderedIds = [];
  for (var i = 0; i < rawItems.length; i++) {
    var item = rawItems[i] || {};
    var idProduk = String(item.id_produk || '').trim();
    var qty = Number(item.qty);

    if (!idProduk) {
      return jsonError_('ID produk tidak boleh kosong.');
    }
    if (!isFinite(qty) || Math.floor(qty) !== qty || qty <= 0 || qty > 9999) {
      return jsonError_('Jumlah (qty) produk harus bilangan bulat positif (1 - 9999).');
    }
    if (!mergedQty[idProduk]) {
      mergedQty[idProduk] = 0;
      orderedIds.push(idProduk);
    }
    mergedQty[idProduk] += qty;
  }

  var validatedItems = [];
  var totalServer = 0;

  for (var k = 0; k < orderedIds.length; k++) {
    var pid = orderedIds[k];
    var prod = productMap[pid];
    if (!prod) {
      return jsonError_('Produk sudah dihapus. Muat ulang daftar produk.');
    }

    var tenant = tenantMap[prod.id_tenant];
    if (!tenant) {
      return jsonError_('Produk sudah dihapus. Muat ulang daftar produk.');
    }
    if (prod.ketersediaan === 'habis') {
      return jsonError_('Produk "' + prod.nama + '" sedang habis. Muat ulang daftar produk.');
    }

    var itemQty = mergedQty[pid];
    var hargaServer = Math.round(Number(prod.harga));
    if (!isFinite(hargaServer) || hargaServer < 0) {
      return jsonError_('Harga produk "' + prod.nama + '" di database tidak valid.');
    }
    var subtotalServer = hargaServer * itemQty;
    totalServer += subtotalServer;

    validatedItems.push({
      id_tenant: prod.id_tenant,
      nama_tenant: tenant.nama,
      id_produk: prod.id,
      nama_produk: prod.nama,
      harga: hargaServer,
      qty: itemQty,
      subtotal: subtotalServer
    });
  }

  var bayarServer;
  var kembalianServer;
  if (metode === 'qris') {
    // Untuk QRIS, server memaksa bayar = total dan kembalian = 0
    bayarServer = totalServer;
    kembalianServer = 0;
  } else {
    if (bayarInput < totalServer) {
      return jsonError_('Uang diterima kurang. Total belanja adalah Rp ' + totalServer + '.');
    }
    bayarServer = bayarInput;
    kembalianServer = bayarServer - totalServer;
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (lockErr) {
    return jsonError_('Server sedang sibuk memproses antrean kasir lain. Silakan kirim ulang.');
  }

  try {
    var ss = getSpreadsheet_();
    var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
    var detailSheet = ss.getSheetByName(SHEET_DETAIL);
    if (!txSheet || !detailSheet) {
      return jsonError_('Tab Transaksi atau Detail belum tersedia. Jalankan setupSheets terlebih dahulu.');
    }

    var txCol = getColumnMap_(txSheet);
    var txColsCount = Math.max(txSheet.getLastColumn(), HEADERS_TRANSAKSI.length);
    var detailCol = getColumnMap_(detailSheet);
    var detailColsCount = Math.max(detailSheet.getLastColumn(), HEADERS_DETAIL.length);

    // Cek idempotensi berdasarkan no_pesanan
    var orderNumVal = extractOrderNumber_(noPesanan, expectedPrefix);
    var txLastRow = txSheet.getLastRow();
    if (txLastRow > 1 && txCol.no_pesanan) {
      var existingNumbers = txSheet.getRange(2, txCol.no_pesanan, txLastRow - 1, 1).getValues();
      for (var r = 0; r < existingNumbers.length; r++) {
        if (String(existingNumbers[r][0] || '').trim() === noPesanan) {
          updateLastOrderProp_(role, orderNumVal);
          var existingStats = getCashierStatsAndRecent_(ss, role);
          return jsonOk_({
            duplicate: true,
            no_pesanan: noPesanan,
            summary: existingStats.summary
          });
        }
      }
    }

    var waktuStr = formatTimestamp_(new Date());

    // SATU kali setValues untuk Transaksi (mengikuti pemetaan header)
    var txRowData = [buildRowByColMap_(txCol, txColsCount, {
      no_pesanan: sanitizeForSheet_(noPesanan),
      waktu: waktuStr,
      kasir: role,
      metode: metode,
      total: totalServer,
      bayar: bayarServer,
      kembalian: kembalianServer,
      status: 'aktif',
      bukti: '',
      diubah: ''
    })];
    txSheet.getRange(txLastRow + 1, 1, 1, txColsCount).setValues(txRowData);

    // SATU kali setValues untuk Detail (salin nama_tenant & nama_produk sebagai teks tetap)
    var detailRows = [];
    for (var m = 0; m < validatedItems.length; m++) {
      var vi = validatedItems[m];
      detailRows.push(buildRowByColMap_(detailCol, detailColsCount, {
        no_pesanan: sanitizeForSheet_(noPesanan),
        id_tenant: sanitizeForSheet_(vi.id_tenant),
        nama_tenant: sanitizeForSheet_(vi.nama_tenant),
        id_produk: sanitizeForSheet_(vi.id_produk),
        nama_produk: sanitizeForSheet_(vi.nama_produk),
        harga: vi.harga,
        qty: vi.qty,
        subtotal: vi.subtotal
      }));
    }
    var detailLastRow = detailSheet.getLastRow();
    detailSheet.getRange(detailLastRow + 1, 1, detailRows.length, detailColsCount).setValues(detailRows);

    updateLastOrderProp_(role, orderNumVal);
    SpreadsheetApp.flush();

    var updatedStats = getCashierStatsAndRecent_(ss, role);
    return jsonOk_({
      duplicate: false,
      transaksi: {
        no_pesanan: noPesanan,
        waktu: waktuStr,
        kasir: role,
        metode: metode,
        total: totalServer,
        bayar: bayarServer,
        kembalian: kembalianServer,
        status: 'aktif',
        bukti: false,
        diubah: '',
        items: validatedItems
      },
      summary: updatedStats.summary
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mengedit item dan pembayaran pesanan aktif milik kasir pemanggil.
 * Item yang sudah ada di Detail mempertahankan snapshot harga & nama lama;
 * produk terhapus tidak bisa ditambah qty-nya; item baru memakai harga terkini server.
 * Metode pembayaran tidak dapat diubah.
 */
function handleUpdateTransaction_(session, payload) {
  assertRole_(session, ['kasir1', 'kasir2']);

  var role = session.role;
  var expectedPrefix = getOrderPrefix_(role);
  var noPesanan = sanitizeText_(payload.no_pesanan, 30);

  if (!noPesanan || noPesanan.indexOf(expectedPrefix) !== 0 || !/^K[12]-\d{3,}$/.test(noPesanan)) {
    return jsonError_('Nomor pesanan tidak valid untuk ' + getRoleLabel_(role) + '.');
  }

  var rawItems = payload.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return jsonError_('Minimal harus ada 1 item dalam pesanan.');
  }
  if (rawItems.length > 100) {
    return jsonError_('Jumlah jenis item dalam satu transaksi terlalu banyak.');
  }

  var mergedQty = {};
  var orderedIds = [];
  for (var i = 0; i < rawItems.length; i++) {
    var item = rawItems[i] || {};
    var idProduk = String(item.id_produk || '').trim();
    var qty = Number(item.qty);

    if (!idProduk) {
      return jsonError_('ID produk tidak boleh kosong.');
    }
    if (!isFinite(qty) || Math.floor(qty) !== qty || qty <= 0 || qty > 9999) {
      return jsonError_('Jumlah (qty) produk harus bilangan bulat positif (1 - 9999).');
    }
    if (!mergedQty[idProduk]) {
      mergedQty[idProduk] = 0;
      orderedIds.push(idProduk);
    }
    mergedQty[idProduk] += qty;
  }

  var master = getMasterData_();
  var tenantMap = {};
  for (var t = 0; t < master.tenants.length; t++) {
    tenantMap[master.tenants[t].id] = master.tenants[t];
  }
  var productMap = {};
  for (var p = 0; p < master.products.length; p++) {
    productMap[master.products[p].id] = master.products[p];
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (lockErr) {
    return jsonError_('Server sedang sibuk memproses antrean kasir lain. Silakan coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
    var detailSheet = ss.getSheetByName(SHEET_DETAIL);
    if (!txSheet || !detailSheet || txSheet.getLastRow() <= 1) {
      return jsonError_('Pesanan ' + noPesanan + ' tidak ditemukan.');
    }

    var txCol = getColumnMap_(txSheet);
    var txColsCount = Math.max(txSheet.getLastColumn(), HEADERS_TRANSAKSI.length);
    var cNo = (txCol.no_pesanan || 1) - 1;
    var cWaktu = (txCol.waktu || 2) - 1;
    var cKasir = (txCol.kasir || 3) - 1;
    var cMetode = txCol.metode ? txCol.metode - 1 : -1;
    var cTotal = (txCol.total || 5) - 1;
    var cBayar = (txCol.bayar || 6) - 1;
    var cKembali = (txCol.kembalian || 7) - 1;
    var cStatus = (txCol.status || 8) - 1;
    var cBukti = txCol.bukti ? txCol.bukti - 1 : -1;

    var txRows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var foundRow = -1;
    var foundRowValues = null;

    for (var r = 0; r < txRows.length; r++) {
      if (String(txRows[r][cNo] || '').trim() === noPesanan) {
        foundRow = r + 2;
        foundRowValues = txRows[r];
        break;
      }
    }

    if (foundRow === -1) {
      return jsonError_('Pesanan ' + noPesanan + ' tidak ditemukan.');
    }

    var rowKasir = String(foundRowValues[cKasir] || '').trim().toLowerCase();
    if (rowKasir !== role) {
      return jsonError_('Akses ditolak: Anda tidak boleh mengedit transaksi milik kasir lain.');
    }

    var rowStatus = String(foundRowValues[cStatus] || '').trim().toLowerCase() || 'aktif';
    if (rowStatus !== 'aktif') {
      return jsonError_('Pesanan yang sudah dibatalkan tidak dapat diedit.');
    }

    var rowMetode = cMetode >= 0 ? (String(foundRowValues[cMetode] || '').trim().toLowerCase() || 'tunai') : 'tunai';
    if (rowMetode !== 'tunai' && rowMetode !== 'qris') rowMetode = 'tunai';
    var waktuAsli = formatCellTime_(foundRowValues[cWaktu]);
    var existingBukti = cBukti >= 0 ? String(foundRowValues[cBukti] || '').trim() : '';

    // Kumpulkan snapshot Detail lama dan nomor baris yang harus dihapus
    var dCol = getColumnMap_(detailSheet);
    var detailColsCount = Math.max(detailSheet.getLastColumn(), HEADERS_DETAIL.length);
    var existingSnapByProd = {};
    var rowsToDelete = [];

    if (detailSheet.getLastRow() > 1) {
      var dRows = detailSheet.getRange(2, 1, detailSheet.getLastRow() - 1, detailSheet.getLastColumn()).getValues();
      var cdNo = (dCol.no_pesanan || 1) - 1;
      var cdTenant = (dCol.id_tenant || 2) - 1;
      var cdNamaTenant = (dCol.nama_tenant || 3) - 1;
      var cdProd = (dCol.id_produk || 4) - 1;
      var cdNamaProd = (dCol.nama_produk || 5) - 1;
      var cdHarga = (dCol.harga || 6) - 1;
      var cdQty = (dCol.qty || 7) - 1;

      for (var dr = 0; dr < dRows.length; dr++) {
        if (String(dRows[dr][cdNo] || '').trim() === noPesanan) {
          rowsToDelete.push(dr + 2);
          var snapPid = String(dRows[dr][cdProd] || '').trim();
          var snapQty = Math.round(Number(dRows[dr][cdQty]) || 0);
          if (!existingSnapByProd[snapPid]) {
            existingSnapByProd[snapPid] = {
              id_tenant: String(dRows[dr][cdTenant] || '').trim(),
              nama_tenant: String(dRows[dr][cdNamaTenant] || '').trim(),
              id_produk: snapPid,
              nama_produk: String(dRows[dr][cdNamaProd] || '').trim(),
              harga: Math.round(Number(dRows[dr][cdHarga]) || 0),
              qty: snapQty
            };
          } else {
            existingSnapByProd[snapPid].qty += snapQty;
          }
        }
      }
    }

    var validatedItems = [];
    var totalServer = 0;

    for (var k = 0; k < orderedIds.length; k++) {
      var pid = orderedIds[k];
      var newQty = mergedQty[pid];
      var snap = existingSnapByProd[pid];
      var liveProd = productMap[pid];
      var liveTenant = liveProd ? tenantMap[liveProd.id_tenant] : null;
      var isLiveProduct = Boolean(liveProd && liveTenant);
      var isHabisProduct = Boolean(liveProd && liveProd.ketersediaan === 'habis');

      if (snap) {
        // Produk sudah ada di Detail: pertahankan harga & nama snapshot lama
        if ((!isLiveProduct || isHabisProduct) && newQty > snap.qty) {
          return jsonError_(
            isHabisProduct
              ? 'Produk "' + snap.nama_produk + '" sedang habis, jumlahnya tidak boleh ditambah.'
              : 'Produk "' + snap.nama_produk + '" sudah dihapus, jumlahnya tidak boleh ditambah.'
          );
        }
        var snapSubtotal = snap.harga * newQty;
        totalServer += snapSubtotal;
        validatedItems.push({
          id_tenant: snap.id_tenant,
          nama_tenant: snap.nama_tenant,
          id_produk: snap.id_produk,
          nama_produk: snap.nama_produk,
          harga: snap.harga,
          qty: newQty,
          subtotal: snapSubtotal
        });
      } else {
        // Produk baru: wajib ada di Produk, Tenant tersedia, dan stok tidak habis
        if (!liveProd || !liveTenant) {
          return jsonError_('Produk baru yang dipilih tidak ditemukan atau sudah dihapus.');
        }
        if (isHabisProduct) {
          return jsonError_('Produk "' + liveProd.nama + '" sedang habis dan tidak dapat ditambahkan.');
        }
        var liveHarga = Math.round(Number(liveProd.harga));
        if (!isFinite(liveHarga) || liveHarga < 0) {
          return jsonError_('Harga produk "' + liveProd.nama + '" tidak valid.');
        }
        var liveSub = liveHarga * newQty;
        totalServer += liveSub;
        validatedItems.push({
          id_tenant: liveProd.id_tenant,
          nama_tenant: liveTenant.nama,
          id_produk: liveProd.id,
          nama_produk: liveProd.nama,
          harga: liveHarga,
          qty: newQty,
          subtotal: liveSub
        });
      }
    }

    var bayarServer;
    var kembalianServer;
    if (rowMetode === 'qris') {
      bayarServer = totalServer;
      kembalianServer = 0;
    } else {
      var bayarInput = Number(payload.bayar);
      if (!isFinite(bayarInput) || Math.floor(bayarInput) !== bayarInput || bayarInput < 0 || bayarInput > 1000000000) {
        return jsonError_('Nominal uang diterima harus berupa bilangan bulat Rupiah yang valid.');
      }
      if (bayarInput < totalServer) {
        return jsonError_('Uang diterima kurang. Total belanja adalah Rp ' + totalServer + '.');
      }
      bayarServer = bayarInput;
      kembalianServer = bayarServer - totalServer;
    }

    // Siapkan seluruh baris Detail baru dan Transaksi terbarui sebelum menghapus baris Detail lama
    if (validatedItems.length === 0) {
      return jsonError_('Minimal harus ada 1 item dalam pesanan.');
    }
    var newDetailRows = [];
    for (var m = 0; m < validatedItems.length; m++) {
      var vi = validatedItems[m];
      newDetailRows.push(buildRowByColMap_(dCol, detailColsCount, {
        no_pesanan: sanitizeForSheet_(noPesanan),
        id_tenant: sanitizeForSheet_(vi.id_tenant),
        nama_tenant: sanitizeForSheet_(vi.nama_tenant),
        id_produk: sanitizeForSheet_(vi.id_produk),
        nama_produk: sanitizeForSheet_(vi.nama_produk),
        harga: vi.harga,
        qty: vi.qty,
        subtotal: vi.subtotal
      }));
    }
    if (newDetailRows.length === 0) {
      return jsonError_('Gagal menyiapkan rincian pesanan baru.');
    }

    var diubahText = appendDiubahEntry_(foundRowValues[txCol.diubah ? txCol.diubah - 1 : -1] || '', 'diedit', role);
    var updatedTxRow = [];
    for (var c = 0; c < txColsCount; c++) {
      updatedTxRow.push(c < foundRowValues.length ? foundRowValues[c] : '');
    }
    updatedTxRow[cTotal] = totalServer;
    updatedTxRow[cBayar] = bayarServer;
    updatedTxRow[cKembali] = kembalianServer;
    if (txCol.diubah) {
      updatedTxRow[txCol.diubah - 1] = diubahText;
    }

    // Hapus baris Detail lama dari paling bawah ke atas setelah seluruh data baru siap
    rowsToDelete.sort(function (a, b) { return b - a; });
    for (var delIdx = 0; delIdx < rowsToDelete.length; delIdx++) {
      detailSheet.deleteRow(rowsToDelete[delIdx]);
    }

    // Tulis Detail baru dan perbarui Transaksi dengan SATU kali setValues per sheet
    var detailLastRow = detailSheet.getLastRow();
    detailSheet.getRange(detailLastRow + 1, 1, newDetailRows.length, detailColsCount).setValues(newDetailRows);
    txSheet.getRange(foundRow, 1, 1, txColsCount).setValues([updatedTxRow]);

    SpreadsheetApp.flush();

    var updatedStats = getCashierStatsAndRecent_(ss, role);
    return jsonOk_({
      transaksi: {
        no_pesanan: noPesanan,
        waktu: waktuAsli,
        kasir: role,
        metode: rowMetode,
        total: totalServer,
        bayar: bayarServer,
        kembalian: kembalianServer,
        status: 'aktif',
        bukti: Boolean(existingBukti),
        diubah: diubahText,
        items: validatedItems
      },
      summary: updatedStats.summary
    });
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// BUKTI FOTO QRIS (GOOGLE DRIVE PRIVAT)
// ============================================================================

/**
 * Mengambil atau membuat folder "Bukti Transaksi Market Day" di Google Drive
 * dan menyimpan ID-nya di Script Properties BUKTI_FOLDER_ID.
 */
function getOrCreateBuktiFolder_() {
  var props = PropertiesService.getScriptProperties();
  var savedId = String(props.getProperty(PROP_BUKTI_FOLDER_ID) || '').trim();
  if (savedId) {
    try {
      var existing = DriveApp.getFolderById(savedId);
      if (existing && (!existing.isTrashed || !existing.isTrashed())) {
        return existing;
      }
    } catch (ignore) {}
  }

  var folders = DriveApp.getFoldersByName(BUKTI_FOLDER_NAME);
  while (folders.hasNext()) {
    var candidate = folders.next();
    if (!candidate.isTrashed || !candidate.isTrashed()) {
      props.setProperty(PROP_BUKTI_FOLDER_ID, candidate.getId());
      return candidate;
    }
  }

  var created = DriveApp.createFolder(BUKTI_FOLDER_NAME);
  props.setProperty(PROP_BUKTI_FOLDER_ID, created.getId());
  return created;
}

/**
 * Mengunggah foto bukti pembayaran QRIS (JPEG maks 1 MB) ke Google Drive privat
 * dan mencatat link-nya ke kolom bukti di tab Transaksi. Idempoten per no_pesanan.
 */
function handleUploadBukti_(session, payload) {
  assertRole_(session, ['kasir1', 'kasir2']);

  var role = session.role;
  var expectedPrefix = getOrderPrefix_(role);
  var noPesanan = sanitizeText_(payload.no_pesanan, 30);

  if (!noPesanan || noPesanan.indexOf(expectedPrefix) !== 0 || !/^K[12]-\d{3,}$/.test(noPesanan)) {
    return jsonError_('Nomor pesanan tidak valid untuk ' + getRoleLabel_(role) + '.');
  }

  var rawImage = String(payload.image_base64 || '').trim();
  if (!rawImage) {
    return jsonError_('Data foto bukti wajib dikirim.');
  }

  if (rawImage.indexOf('data:') === 0) {
    var jpegPrefixMatch = /^data:image\/jpe?g;base64,/i.exec(rawImage);
    if (!jpegPrefixMatch) {
      return jsonError_('Format foto bukti harus JPEG.');
    }
    rawImage = rawImage.substring(jpegPrefixMatch[0].length);
  }

  var cleanBase64 = rawImage.replace(/\s+/g, '');
  if (!cleanBase64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleanBase64)) {
    return jsonError_('Format base64 foto bukti tidak valid.');
  }

  var bytes;
  try {
    bytes = Utilities.base64Decode(cleanBase64);
  } catch (decErr) {
    return jsonError_('Gagal mendekode foto bukti base64.');
  }

  if (!bytes || bytes.length < 4) {
    return jsonError_('File foto bukti kosong atau rusak.');
  }
  if (bytes.length > MAX_BUKTI_BYTES) {
    return jsonError_('Ukuran foto bukti melebihi batas maksimal 1 MB.');
  }

  // Validasi header JPEG (magic bytes: FF D8 FF)
  var b0 = bytes[0] & 0xFF;
  var b1 = bytes[1] & 0xFF;
  var b2 = bytes[2] & 0xFF;
  if (b0 !== 0xFF || b1 !== 0xD8 || b2 !== 0xFF) {
    return jsonError_('Isi file bukti bukan gambar JPEG yang valid.');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (lockErr) {
    return jsonError_('Server sedang sibuk memproses antrean. Silakan kirim ulang foto.');
  }

  try {
    var ss = getSpreadsheet_();
    var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
    if (!txSheet || txSheet.getLastRow() <= 1) {
      return jsonError_('Pesanan ' + noPesanan + ' tidak ditemukan.');
    }

    var txCol = getColumnMap_(txSheet);
    if (!txCol.bukti) {
      return jsonError_('Kolom bukti belum tersedia di tab Transaksi. Jalankan setupSheets terlebih dahulu.');
    }

    var cNo = (txCol.no_pesanan || 1) - 1;
    var cKasir = (txCol.kasir || 3) - 1;
    var cMetode = txCol.metode ? txCol.metode - 1 : -1;
    var cStatus = (txCol.status || 8) - 1;
    var cBuktiColNum = txCol.bukti;

    var rows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var foundRow = -1;
    var rowData = null;

    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][cNo] || '').trim() === noPesanan) {
        foundRow = i + 2;
        rowData = rows[i];
        break;
      }
    }

    if (foundRow === -1) {
      return jsonError_('Pesanan ' + noPesanan + ' tidak ditemukan.');
    }

    var rowKasir = String(rowData[cKasir] || '').trim().toLowerCase();
    if (rowKasir !== role) {
      return jsonError_('Akses ditolak: pesanan ini milik kasir lain.');
    }

    var rowStatus = String(rowData[cStatus] || '').trim().toLowerCase() || 'aktif';
    if (rowStatus !== 'aktif') {
      return jsonError_('Pesanan berstatus batal dan tidak menerima unggahan foto bukti.');
    }

    var rowMetode = cMetode >= 0 ? (String(rowData[cMetode] || '').trim().toLowerCase() || 'tunai') : 'tunai';
    if (rowMetode !== 'qris') {
      return jsonError_('Foto bukti hanya berlaku untuk pesanan metode QRIS.');
    }

    var existingBukti = String(rowData[cBuktiColNum - 1] || '').trim();
    if (existingBukti) {
      return jsonOk_({
        duplicate: true,
        no_pesanan: noPesanan,
        bukti: existingBukti
      });
    }

    var folder = getOrCreateBuktiFolder_();
    var tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
    var stamp = Utilities.formatDate(new Date(), tz, 'yyyyMMdd-HHmmss');
    var fileName = noPesanan + '_' + stamp + '.jpg';
    var blob = Utilities.newBlob(bytes, 'image/jpeg', fileName);
    var file = folder.createFile(blob);
    var fileId = file.getId();
    var viewLink = 'https://drive.google.com/file/d/' + fileId + '/view';

    txSheet.getRange(foundRow, cBuktiColNum).setValue(viewLink);
    SpreadsheetApp.flush();

    return jsonOk_({
      duplicate: false,
      no_pesanan: noPesanan,
      bukti: viewLink
    });
  } finally {
    lock.releaseLock();
  }
}

function extractDriveFileId_(buktiLink) {
  var raw = String(buktiLink || '').trim();
  if (!raw) return '';
  var idMatch = /\/d\/([a-zA-Z0-9_-]+)/.exec(raw) || /[?&]id=([a-zA-Z0-9_-]+)/.exec(raw);
  return idMatch ? idMatch[1] : raw;
}

/**
 * Mengambil foto bukti dari Google Drive sebagai data URL base64 (khusus Admin)
 * tanpa membuka akses publik pada file Drive.
 */
function handleGetBukti_(session, payload) {
  assertRole_(session, ['admin']);

  var noPesanan = String(payload.no_pesanan || '').trim();
  if (!noPesanan) {
    return jsonError_('Nomor pesanan wajib diisi.');
  }

  var ss = getSpreadsheet_();
  var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
  if (!txSheet || txSheet.getLastRow() <= 1) {
    return jsonError_('Data transaksi tidak ditemukan.');
  }

  var txCol = getColumnMap_(txSheet);
  if (!txCol.bukti) {
    return jsonError_('Kolom bukti belum tersedia di tab Transaksi.');
  }

  var cNo = (txCol.no_pesanan || 1) - 1;
  var cBukti = txCol.bukti - 1;
  var rows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
  var buktiLink = '';
  var found = false;

  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][cNo] || '').trim() === noPesanan) {
      found = true;
      buktiLink = String(rows[i][cBukti] || '').trim();
      break;
    }
  }

  if (!found) {
    return jsonError_('Pesanan ' + noPesanan + ' tidak ditemukan.');
  }
  if (!buktiLink) {
    return jsonError_('Pesanan ' + noPesanan + ' belum memiliki foto bukti.');
  }

  var fileId = extractDriveFileId_(buktiLink);
  if (!fileId) {
    return jsonError_('Link foto bukti tidak valid.');
  }

  try {
    var file = DriveApp.getFileById(fileId);
    var blob = file.getBlob();
    var contentType = blob.getContentType() || 'image/jpeg';
    var base64 = Utilities.base64Encode(blob.getBytes());
    return jsonOk_({
      no_pesanan: noPesanan,
      dataUrl: 'data:' + contentType + ';base64,' + base64,
      link: buktiLink
    });
  } catch (err) {
    return jsonError_('Foto bukti gagal diambil dari Google Drive: ' + err.message);
  }
}

// ============================================================================
// KELOLA TENANT & PRODUK (HAPUS = HAPUS BARIS, ID MONOTONIK DI SCRIPT PROPERTIES)
// ============================================================================

/**
 * Menghasilkan ID berikutnya yang tidak pernah dipakai ulang (disimpan di Script Properties).
 * WAJIB dipanggil di dalam LockService.
 */
/**
 * Memastikan penghitung ID di Script Properties tidak lebih kecil daripada
 * ID tertinggi yang pernah ada di master (Tenant/Produk) maupun Detail + 1.
 * Dipanggil saat setup, sebelum pembuatan ID baru, dan sebelum penghapusan baris.
 */
function ensureSequenceFloor_(ss, propKey, prefix) {
  var props = PropertiesService.getScriptProperties();
  var stored = props.getProperty(propKey);
  var currentNext = parseInt(stored, 10);
  if (isNaN(currentNext) || currentNext < 1) {
    currentNext = 1;
  }

  var maxNo = 0;
  if (prefix === 'T') {
    var tenants = readTenants_(ss);
    for (var i = 0; i < tenants.length; i++) {
      maxNo = Math.max(maxNo, extractIdNumber_(tenants[i].id, 'T'));
    }
  } else {
    var products = readProducts_(ss);
    for (var j = 0; j < products.length; j++) {
      maxNo = Math.max(maxNo, extractIdNumber_(products[j].id, 'P'));
    }
  }

  var detailSheet = ss.getSheetByName(SHEET_DETAIL);
  if (detailSheet && detailSheet.getLastRow() > 1) {
    var dCol = getColumnMap_(detailSheet);
    var targetCol = prefix === 'T' ? dCol.id_tenant : dCol.id_produk;
    if (targetCol) {
      var vals = detailSheet.getRange(2, targetCol, detailSheet.getLastRow() - 1, 1).getValues();
      for (var k = 0; k < vals.length; k++) {
        maxNo = Math.max(maxNo, extractIdNumber_(vals[k][0], prefix));
      }
    }
  }

  var floorNext = maxNo + 1;
  var nextNo = Math.max(currentNext, floorNext);
  if (!stored || nextNo !== currentNext) {
    props.setProperty(propKey, String(nextNo));
  }
  return nextNo;
}

function getNextSequenceId_(ss, propKey, prefix) {
  var props = PropertiesService.getScriptProperties();
  var nextNo = ensureSequenceFloor_(ss, propKey, prefix);
  props.setProperty(propKey, String(nextNo + 1));

  var padded = String(nextNo);
  while (padded.length < 3) {
    padded = '0' + padded;
  }
  return prefix + padded;
}

function extractIdNumber_(rawId, prefix) {
  var s = String(rawId || '').trim();
  if (s.indexOf(prefix) !== 0) return 0;
  var n = parseInt(s.substring(prefix.length), 10);
  return !isNaN(n) && n > 0 ? n : 0;
}

function handleSaveTenant_(session, payload) {
  assertRole_(session, ['kasir1', 'kasir2', 'admin']);

  var id = String(payload.id || '').trim();
  var nama = sanitizeText_(payload.nama, 80);
  var area = String(payload.area || '').trim().toLowerCase();

  if (!nama) {
    return jsonError_('Nama tenant wajib diisi.');
  }
  if (area !== 'ikhwan' && area !== 'akhwat') {
    return jsonError_('Area tenant harus "ikhwan" atau "akhwat".');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Periksa koneksi lalu coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(SHEET_TENANT);
    var colMap = getColumnMap_(sheet);
    var numCols = Math.max(sheet.getLastColumn(), HEADERS_TENANT.length);
    var tenants = readTenants_(ss);
    var cleanName = sanitizeForSheet_(nama);
    var savedTenant;

    if (id) {
      var target = null;
      for (var i = 0; i < tenants.length; i++) {
        if (tenants[i].id === id) {
          target = tenants[i];
          break;
        }
      }
      if (!target) {
        return jsonError_('Tenant tidak ditemukan.');
      }
      var editRow = buildRowByColMap_(colMap, numCols, {
        id: target.id,
        nama: cleanName,
        area: area
      });
      sheet.getRange(target._row, 1, 1, numCols).setValues([editRow]);
      savedTenant = { id: target.id, nama: cleanName, area: area };
    } else {
      var newId = getNextSequenceId_(ss, PROP_NEXT_TENANT, 'T');
      var lastRow = sheet.getLastRow();
      var newRow = buildRowByColMap_(colMap, numCols, {
        id: newId,
        nama: cleanName,
        area: area
      });
      sheet.getRange(lastRow + 1, 1, 1, numCols).setValues([newRow]);
      savedTenant = { id: newId, nama: cleanName, area: area };
    }

    var masterVersion = bumpMasterVersion_();
    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({ tenant: savedTenant, version: masterVersion });
  } finally {
    lock.releaseLock();
  }
}

function handleSaveProduct_(session, payload) {
  assertRole_(session, ['kasir1', 'kasir2', 'admin']);

  var id = String(payload.id || '').trim();
  var idTenant = String(payload.id_tenant || '').trim();
  var nama = sanitizeText_(payload.nama, 100);
  var harga = Number(payload.harga);

  if (!idTenant) {
    return jsonError_('Tenant produk wajib dipilih.');
  }
  if (!nama) {
    return jsonError_('Nama produk wajib diisi.');
  }
  if (!isFinite(harga) || Math.floor(harga) !== harga || harga < 0 || harga > 100000000) {
    return jsonError_('Harga harus berupa bilangan bulat Rupiah >= 0.');
  }

  var cachedMaster = getMasterData_();
  var tenantMap = {};
  for (var t = 0; t < cachedMaster.tenants.length; t++) {
    tenantMap[cachedMaster.tenants[t].id] = cachedMaster.tenants[t];
  }
  var targetTenant = tenantMap[idTenant];
  if (!targetTenant) {
    return jsonError_('Tenant tidak ditemukan.');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Periksa koneksi lalu coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(SHEET_PRODUK);
    var tenantSheet = ss.getSheetByName(SHEET_TENANT);
    var pColMap = ensureProdukAvailabilityCol_(sheet);
    var tColMap = getColumnMap_(tenantSheet);
    var numCols = Math.max(sheet.getLastColumn(), HEADERS_PRODUK.length);
    var products = readProducts_(ss);
    var cleanName = sanitizeForSheet_(nama);
    var savedProd;

    if (id) {
      var targetProd = null;
      for (var p = 0; p < products.length; p++) {
        if (products[p].id === id) {
          targetProd = products[p];
          break;
        }
      }
      if (!targetProd) {
        return jsonError_('Produk tidak ditemukan.');
      }
      var keepAvail = payload.ketersediaan !== undefined
        ? normalizeAvailability_(payload.ketersediaan)
        : (targetProd.ketersediaan || 'tersedia');
      // Pertahankan rumus VLOOKUP pada kolom nama_tenant (tidak menulis nilai manual)
      var editRow = buildRowByColMap_(pColMap, numCols, {
        id: targetProd.id,
        id_tenant: idTenant,
        nama_tenant: buildProductTenantFormula_(targetProd._row, pColMap, tColMap),
        nama: cleanName,
        harga: harga,
        ketersediaan: keepAvail
      });
      sheet.getRange(targetProd._row, 1, 1, numCols).setValues([editRow]);
      savedProd = { id: targetProd.id, id_tenant: idTenant, nama: cleanName, harga: harga, ketersediaan: keepAvail };
    } else {
      var newId = getNextSequenceId_(ss, PROP_NEXT_PRODUCT, 'P');
      var nextRow = sheet.getLastRow() + 1;
      var newAvail = normalizeAvailability_(payload.ketersediaan);
      var newRow = buildRowByColMap_(pColMap, numCols, {
        id: newId,
        id_tenant: idTenant,
        nama_tenant: buildProductTenantFormula_(nextRow, pColMap, tColMap),
        nama: cleanName,
        harga: harga,
        ketersediaan: newAvail
      });
      sheet.getRange(nextRow, 1, 1, numCols).setValues([newRow]);
      savedProd = { id: newId, id_tenant: idTenant, nama: cleanName, harga: harga, ketersediaan: newAvail };
    }

    var masterVersion = bumpMasterVersion_();
    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({ product: savedProd, version: masterVersion });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mengubah status ketersediaan produk ("tersedia" <-> "habis").
 * Dapat diakses oleh Kasir 1, Kasir 2, dan Admin.
 */
function handleToggleProductStatus_(session, payload) {
  assertRole_(session, ['kasir1', 'kasir2', 'admin']);

  var id = String(payload.id || '').trim();
  if (!id) {
    return jsonError_('ID produk wajib diisi.');
  }

  var hasExplicitStatus = payload.ketersediaan !== undefined && payload.ketersediaan !== null && payload.ketersediaan !== '';
  var explicitStatus = hasExplicitStatus ? String(payload.ketersediaan).trim().toLowerCase() : '';
  if (hasExplicitStatus && explicitStatus !== 'tersedia' && explicitStatus !== 'habis') {
    return jsonError_('Status ketersediaan produk harus "tersedia" atau "habis".');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Periksa koneksi lalu coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(SHEET_PRODUK);
    if (!sheet) {
      return jsonError_('Tab Produk tidak ditemukan.');
    }
    var pColMap = ensureProdukAvailabilityCol_(sheet);
    var products = readProducts_(ss);
    var targetProd = null;
    for (var i = 0; i < products.length; i++) {
      if (products[i].id === id) {
        targetProd = products[i];
        break;
      }
    }
    if (!targetProd) {
      return jsonError_('Produk tidak ditemukan.');
    }

    var currentStatus = targetProd.ketersediaan || 'tersedia';
    var nextStatus = hasExplicitStatus
      ? explicitStatus
      : (currentStatus === 'habis' ? 'tersedia' : 'habis');

    sheet.getRange(targetProd._row, pColMap.ketersediaan).setValue(nextStatus);
    var masterVersion = bumpMasterVersion_();

    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({
      product: {
        id: targetProd.id,
        id_tenant: targetProd.id_tenant,
        nama: targetProd.nama,
        harga: targetProd.harga,
        ketersediaan: nextStatus
      },
      version: masterVersion
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menghapus baris produk secara permanen dari sheet Produk.
 */
function handleDeleteProduct_(session, payload) {
  assertRole_(session, ['kasir1', 'kasir2', 'admin']);

  var id = String(payload.id || '').trim();
  if (!id) {
    return jsonError_('ID produk wajib diisi.');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Silakan coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var prodSheet = ss.getSheetByName(SHEET_PRODUK);
    var products = readProducts_(ss);
    var targetProd = null;
    for (var i = 0; i < products.length; i++) {
      if (products[i].id === id) {
        targetProd = products[i];
        break;
      }
    }
    if (!targetProd) {
      return jsonError_('Produk tidak ditemukan.');
    }

    ensureSequenceFloor_(ss, PROP_NEXT_PRODUCT, 'P');
    prodSheet.deleteRow(targetProd._row);

    var masterVersion = bumpMasterVersion_();
    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({
      deletedTenantIds: [],
      deletedProductIds: [id],
      version: masterVersion
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menghapus baris tenant beserta baris produknya (mode: "semua")
 * atau hanya baris produknya saja (mode: "produk_saja") dari bawah ke atas.
 */
function handleDeleteTenant_(session, payload) {
  assertRole_(session, ['kasir1', 'kasir2', 'admin']);

  var id = String(payload.id || '').trim();
  var mode = String(payload.mode || 'semua').trim().toLowerCase();

  if (!id) {
    return jsonError_('ID tenant wajib diisi.');
  }
  if (mode !== 'semua' && mode !== 'produk_saja') {
    return jsonError_('Mode penghapusan tenant harus "semua" atau "produk_saja".');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Silakan coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var tenantSheet = ss.getSheetByName(SHEET_TENANT);
    var prodSheet = ss.getSheetByName(SHEET_PRODUK);
    var tenants = readTenants_(ss);
    var products = readProducts_(ss);

    var targetTenant = null;
    for (var i = 0; i < tenants.length; i++) {
      if (tenants[i].id === id) {
        targetTenant = tenants[i];
        break;
      }
    }
    if (!targetTenant) {
      return jsonError_('Tenant tidak ditemukan.');
    }

    var rowsToDelete = [];
    for (var k = 0; k < products.length; k++) {
      if (products[k].id_tenant === id) {
        rowsToDelete.push({ id: products[k].id, row: products[k]._row });
      }
    }

    ensureSequenceFloor_(ss, PROP_NEXT_PRODUCT, 'P');
    if (mode === 'semua') {
      ensureSequenceFloor_(ss, PROP_NEXT_TENANT, 'T');
    }

    // Hapus baris produk dari paling bawah ke atas agar nomor baris tidak bergeser
    rowsToDelete.sort(function (a, b) { return b.row - a.row; });
    var deletedProductIds = [];
    for (var r = 0; r < rowsToDelete.length; r++) {
      prodSheet.deleteRow(rowsToDelete[r].row);
      deletedProductIds.push(rowsToDelete[r].id);
    }

    var deletedTenantIds = [];
    if (mode === 'semua') {
      tenantSheet.deleteRow(targetTenant._row);
      deletedTenantIds.push(id);
    }

    var masterVersion = bumpMasterVersion_();
    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({
      mode: mode,
      tenantId: id,
      deletedTenantIds: deletedTenantIds,
      deletedProductIds: deletedProductIds,
      version: masterVersion
    });
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// AKSI KHUSUS ADMIN
// ============================================================================

function handleGetAdminData_(session) {
  assertRole_(session, ['admin']);
  var master = getMasterData_();
  return jsonOk_(computeAdminData_(master));
}

/**
 * Menghitung rekap per kasir dan per tenant dari sheet Detail & Transaksi aktif.
 * Tenant yang barisnya sudah terhapus tetap muncul di rekap menggunakan nama_tenant
 * dari baris Detail terbaru dengan tanda `dihapus: true`.
 */
function computeAdminData_(master) {
  var ss = getSpreadsheet_();
  var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
  var detailSheet = ss.getSheetByName(SHEET_DETAIL);

  var tenants = master.tenants.map(function (t) {
    return { id: t.id, nama: t.nama, area: t.area };
  });
  var products = master.products.map(function (p) {
    return {
      id: p.id,
      id_tenant: p.id_tenant,
      nama: p.nama,
      harga: p.harga,
      ketersediaan: p.ketersediaan || 'tersedia'
    };
  });

  var tenantMap = {};
  var tenantRecapMap = {};
  for (var i = 0; i < tenants.length; i++) {
    tenantMap[tenants[i].id] = tenants[i];
    tenantRecapMap[tenants[i].id] = {
      id: tenants[i].id,
      nama: tenants[i].nama,
      area: tenants[i].area,
      dihapus: false,
      jumlahPesanan: 0,
      jumlahItem: 0,
      totalUang: 0,
      _orderSet: {}
    };
  }

  var totalPesanan = 0;
  var totalUangMasuk = 0;
  var totalTunai = 0;
  var totalQris = 0;
  var uangKasir1 = 0;
  var tunaiKasir1 = 0;
  var qrisKasir1 = 0;
  var uangKasir2 = 0;
  var tunaiKasir2 = 0;
  var qrisKasir2 = 0;
  var pesananKasir1 = 0;
  var pesananKasir2 = 0;

  var batalJumlah = 0;
  var batalTotalUang = 0;
  var batalOlehKasir = 0;
  var batalOlehAdmin = 0;

  var activeTxSet = {};
  var txMap = {};
  var transactions = [];

  if (txSheet && txSheet.getLastRow() > 1) {
    var txCol = getColumnMap_(txSheet);
    var txRows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var cNo = (txCol.no_pesanan || 1) - 1;
    var cWaktu = (txCol.waktu || 2) - 1;
    var cKasir = (txCol.kasir || 3) - 1;
    var cMetode = txCol.metode ? txCol.metode - 1 : -1;
    var cTotal = (txCol.total || 5) - 1;
    var cBayar = (txCol.bayar || 6) - 1;
    var cKembali = (txCol.kembalian || 7) - 1;
    var cStatus = (txCol.status || 8) - 1;
    var cBukti = txCol.bukti ? txCol.bukti - 1 : -1;
    var cDiubah = txCol.diubah ? txCol.diubah - 1 : -1;

    for (var r = 0; r < txRows.length; r++) {
      var noPesanan = String(txRows[r][cNo] || '').trim();
      if (!noPesanan) continue;
      var waktu = formatCellTime_(txRows[r][cWaktu]);
      var kasir = String(txRows[r][cKasir] || '').trim().toLowerCase();
      var txMetode = cMetode >= 0 ? (String(txRows[r][cMetode] || '').trim().toLowerCase() || 'tunai') : 'tunai';
      if (txMetode !== 'tunai' && txMetode !== 'qris') txMetode = 'tunai';
      var total = Math.round(Number(txRows[r][cTotal]) || 0);
      var bayar = Math.round(Number(txRows[r][cBayar]) || 0);
      var kembalian = Math.round(Number(txRows[r][cKembali]) || 0);
      var txStatus = String(txRows[r][cStatus] || '').trim().toLowerCase() || 'aktif';
      var bukti = cBukti >= 0 ? String(txRows[r][cBukti] || '').trim() : '';
      var diubah = cDiubah >= 0 ? String(txRows[r][cDiubah] || '').trim() : '';

      var txObj = {
        no_pesanan: noPesanan,
        waktu: waktu,
        kasir: kasir,
        metode: txMetode,
        total: total,
        bayar: bayar,
        kembalian: kembalian,
        status: txStatus,
        bukti: bukti,
        hasBukti: Boolean(bukti),
        diubah: diubah,
        catatan: diubah,
        batalOleh: '',
        batalPada: '',
        items: []
      };
      if (txStatus === 'batal') {
        var batalInfo = extractLastBatalInfo_(diubah);
        txObj.batalOleh = batalInfo.batalOleh;
        txObj.batalPada = batalInfo.batalPada;
      }
      transactions.push(txObj);
      txMap[noPesanan] = txObj;

      if (txStatus === 'aktif') {
        activeTxSet[noPesanan] = true;
        totalPesanan += 1;
        totalUangMasuk += total;
        if (txMetode === 'qris') {
          totalQris += total;
        } else {
          totalTunai += total;
        }
        if (kasir === 'kasir1') {
          uangKasir1 += total;
          pesananKasir1 += 1;
          if (txMetode === 'qris') qrisKasir1 += total;
          else tunaiKasir1 += total;
        } else if (kasir === 'kasir2') {
          uangKasir2 += total;
          pesananKasir2 += 1;
          if (txMetode === 'qris') qrisKasir2 += total;
          else tunaiKasir2 += total;
        }
      } else if (txStatus === 'batal') {
        batalJumlah += 1;
        batalTotalUang += total;
        if (txObj.batalOleh === 'kasir1' || txObj.batalOleh === 'kasir2') {
          batalOlehKasir += 1;
        } else if (txObj.batalOleh === 'admin') {
          batalOlehAdmin += 1;
        }
      }
    }
  }

  if (detailSheet && detailSheet.getLastRow() > 1) {
    var dCol = getColumnMap_(detailSheet);
    var detailRows = detailSheet.getRange(2, 1, detailSheet.getLastRow() - 1, detailSheet.getLastColumn()).getValues();
    var cdNo = (dCol.no_pesanan || 1) - 1;
    var cdTenant = (dCol.id_tenant || 2) - 1;
    var cdNamaTenant = (dCol.nama_tenant || 3) - 1;
    var cdProd = (dCol.id_produk || 4) - 1;
    var cdNamaProd = (dCol.nama_produk || 5) - 1;
    var cdHarga = (dCol.harga || 6) - 1;
    var cdQty = (dCol.qty || 7) - 1;
    var cdSub = (dCol.subtotal || 8) - 1;

    for (var d = 0; d < detailRows.length; d++) {
      var dNo = String(detailRows[d][cdNo] || '').trim();
      if (!dNo) continue;

      var idTenant = String(detailRows[d][cdTenant] || '').trim();
      var namaTenantDetail = String(detailRows[d][cdNamaTenant] || '').trim();
      var idProduk = String(detailRows[d][cdProd] || '').trim();
      var namaProduk = String(detailRows[d][cdNamaProd] || '').trim();
      var harga = Math.round(Number(detailRows[d][cdHarga]) || 0);
      var qty = Math.round(Number(detailRows[d][cdQty]) || 0);
      var subtotal = Math.round(Number(detailRows[d][cdSub]) || 0);

      if (txMap[dNo]) {
        txMap[dNo].items.push({
          id_tenant: idTenant,
          nama_tenant: namaTenantDetail,
          id_produk: idProduk,
          nama_produk: namaProduk,
          harga: harga,
          qty: qty,
          subtotal: subtotal
        });
      }

      if (activeTxSet[dNo]) {
        if (!tenantRecapMap[idTenant]) {
          tenantRecapMap[idTenant] = {
            id: idTenant,
            nama: namaTenantDetail || idTenant,
            area: '-',
            dihapus: true,
            jumlahPesanan: 0,
            jumlahItem: 0,
            totalUang: 0,
            _orderSet: {}
          };
        } else if (!tenantMap[idTenant] && namaTenantDetail) {
          // Gunakan nama_tenant dari baris Detail terbaru untuk tenant yang sudah dihapus
          tenantRecapMap[idTenant].nama = namaTenantDetail;
        }

        var rec = tenantRecapMap[idTenant];
        if (!rec._orderSet[dNo]) {
          rec._orderSet[dNo] = true;
          rec.jumlahPesanan += 1;
        }
        rec.jumlahItem += qty;
        rec.totalUang += subtotal;
      }
    }
  }

  var perTenant = [];
  for (var tid in tenantRecapMap) {
    var entry = tenantRecapMap[tid];
    perTenant.push({
      id: entry.id,
      nama: entry.nama,
      area: entry.area,
      dihapus: entry.dihapus,
      jumlahPesanan: entry.jumlahPesanan,
      jumlahItem: entry.jumlahItem,
      totalUang: entry.totalUang
    });
  }

  return {
    config: master.config,
    masterVersion: getMasterVersion_(),
    tenants: tenants,
    products: products,
    recap: {
      totalPesanan: totalPesanan,
      totalUangMasuk: totalUangMasuk,
      totalTunai: totalTunai,
      totalQris: totalQris,
      uangKasir1: uangKasir1,
      tunaiKasir1: tunaiKasir1,
      qrisKasir1: qrisKasir1,
      uangKasir2: uangKasir2,
      tunaiKasir2: tunaiKasir2,
      qrisKasir2: qrisKasir2,
      pesananKasir1: pesananKasir1,
      pesananKasir2: pesananKasir2,
      dibatalkan: {
        jumlah: batalJumlah,
        totalUang: batalTotalUang,
        olehKasir: batalOlehKasir,
        olehAdmin: batalOlehAdmin
      },
      perTenant: perTenant,
      diperbaruiPada: formatTimestamp_(new Date())
    },
    transactions: transactions.reverse()
  };
}

function handleCancelTransaction_(session, payload) {
  assertRole_(session, ['kasir1', 'kasir2', 'admin']);

  var role = session.role;
  var noPesanan = String(payload.no_pesanan || '').trim();
  if (!noPesanan) {
    return jsonError_('Nomor pesanan wajib diisi.');
  }

  if (role !== 'admin') {
    var expectedPrefix = getOrderPrefix_(role);
    if (noPesanan.indexOf(expectedPrefix) !== 0) {
      return jsonError_('Akses ditolak: Anda hanya dapat membatalkan pesanan milik kasir Anda sendiri.');
    }
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Silakan coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
    if (!txSheet || txSheet.getLastRow() <= 1) {
      return jsonError_('Data transaksi tidak ditemukan.');
    }

    var txCol = getColumnMap_(txSheet);
    var cNo = (txCol.no_pesanan || 1) - 1;
    var cKasir = (txCol.kasir || 3) - 1;
    var cStatusColNum = txCol.status || 8;
    var cDiubahColNum = txCol.diubah || 0;
    var rows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var foundRow = -1;
    var currentStatus = '';
    var rowKasir = '';

    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][cNo] || '').trim() === noPesanan) {
        foundRow = i + 2;
        currentStatus = String(rows[i][cStatusColNum - 1] || '').trim().toLowerCase();
        rowKasir = String(rows[i][cKasir] || '').trim().toLowerCase();
        break;
      }
    }

    if (foundRow === -1) {
      return jsonError_('Transaksi ' + noPesanan + ' tidak ditemukan.');
    }
    if (role !== 'admin' && rowKasir !== role) {
      return jsonError_('Akses ditolak: Anda hanya dapat membatalkan pesanan milik kasir Anda sendiri.');
    }
    if (currentStatus === 'batal') {
      return jsonError_('Transaksi ' + noPesanan + ' sudah berstatus batal.');
    }

    var srcRow = rows[foundRow - 2];
    var existingDiubah = cDiubahColNum > 0 && cDiubahColNum - 1 < srcRow.length ? srcRow[cDiubahColNum - 1] : '';
    var diubahText = appendDiubahEntry_(existingDiubah, 'batal', role);
    var txColsCount = Math.max(txSheet.getLastColumn(), HEADERS_TRANSAKSI.length);
    var updatedRow = [];
    for (var colIdx = 0; colIdx < txColsCount; colIdx++) {
      updatedRow.push(colIdx < srcRow.length ? srcRow[colIdx] : '');
    }
    updatedRow[cStatusColNum - 1] = 'batal';
    if (cDiubahColNum > 0) {
      updatedRow[cDiubahColNum - 1] = diubahText;
    }
    txSheet.getRange(foundRow, 1, 1, txColsCount).setValues([updatedRow]);
    SpreadsheetApp.flush();

    if (role === 'admin') {
      var master = getMasterData_();
      return jsonOk_(computeAdminData_(master));
    }

    var updatedStats = getCashierStatsAndRecent_(ss, role);
    return jsonOk_({
      no_pesanan: noPesanan,
      status: 'batal',
      diubah: diubahText,
      summary: updatedStats.summary
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mengembalikan transaksi berstatus "batal" menjadi "aktif" (HANYA Admin).
 * Baris Detail dan link foto bukti di Drive tidak diubah/disentuh.
 * Menambahkan catatan "dikembalikan oleh admin" ke kolom diubah.
 */
function handleRestoreTransaction_(session, payload) {
  assertRole_(session, ['admin']);

  var noPesanan = String(payload.no_pesanan || '').trim();
  if (!noPesanan) {
    return jsonError_('Nomor pesanan wajib diisi.');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Silakan coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
    if (!txSheet || txSheet.getLastRow() <= 1) {
      return jsonError_('Data transaksi tidak ditemukan.');
    }

    var txCol = getColumnMap_(txSheet);
    var cNo = (txCol.no_pesanan || 1) - 1;
    var cStatusColNum = txCol.status || 8;
    var cDiubahColNum = txCol.diubah || 0;
    var rows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var foundRow = -1;
    var currentStatus = '';

    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][cNo] || '').trim() === noPesanan) {
        foundRow = i + 2;
        currentStatus = String(rows[i][cStatusColNum - 1] || '').trim().toLowerCase() || 'aktif';
        break;
      }
    }

    if (foundRow === -1) {
      return jsonError_('Transaksi ' + noPesanan + ' tidak ditemukan.');
    }
    if (currentStatus === 'aktif') {
      return jsonError_('Transaksi ' + noPesanan + ' sudah berstatus aktif.');
    }
    if (currentStatus !== 'batal') {
      return jsonError_('Transaksi ' + noPesanan + ' tidak berstatus batal sehingga tidak dapat dikembalikan.');
    }

    var srcRow = rows[foundRow - 2];
    var existingDiubah = cDiubahColNum > 0 && cDiubahColNum - 1 < srcRow.length ? srcRow[cDiubahColNum - 1] : '';
    var diubahText = appendDiubahEntry_(existingDiubah, 'dikembalikan', 'admin');
    var txColsCount = Math.max(txSheet.getLastColumn(), HEADERS_TRANSAKSI.length);
    var updatedRow = [];
    for (var colIdx = 0; colIdx < txColsCount; colIdx++) {
      updatedRow.push(colIdx < srcRow.length ? srcRow[colIdx] : '');
    }
    updatedRow[cStatusColNum - 1] = 'aktif';
    if (cDiubahColNum > 0) {
      updatedRow[cDiubahColNum - 1] = diubahText;
    }
    txSheet.getRange(foundRow, 1, 1, txColsCount).setValues([updatedRow]);
    SpreadsheetApp.flush();

    var master = getMasterData_();
    return jsonOk_(computeAdminData_(master));
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menghapus daftar nomor baris (1-based) secara efisien dari paling bawah ke atas,
 * mengelompokkan baris-baris berurutan ke dalam satu panggilan deleteRows().
 */
function deleteRowIndicesGrouped_(sheet, rowIndices) {
  if (!sheet || !rowIndices || rowIndices.length === 0) return;
  var sorted = rowIndices.slice().sort(function (a, b) { return b - a; });
  var dedup = [];
  for (var i = 0; i < sorted.length; i++) {
    if (i === 0 || sorted[i] !== sorted[i - 1]) {
      dedup.push(sorted[i]);
    }
  }
  var idx = 0;
  while (idx < dedup.length) {
    var endRow = dedup[idx];
    var startRow = endRow;
    while (idx + 1 < dedup.length && dedup[idx + 1] === startRow - 1) {
      idx += 1;
      startRow = dedup[idx];
    }
    var count = endRow - startRow + 1;
    if (count > 1) {
      sheet.deleteRows(startRow, count);
    } else {
      sheet.deleteRow(startRow);
    }
    idx += 1;
  }
}

/**
 * Memindahkan file foto bukti Drive ke Sampah secara aman tanpa membatalkan
 * penghapusan transaksi apabila file tidak ditemukan atau gagal diakses.
 */
function trashBuktiFile_(buktiLink) {
  var raw = String(buktiLink || '').trim();
  if (!raw) return 'tidak ada foto';
  var fileId = extractDriveFileId_(raw);
  if (!fileId) return 'gagal dipindah';
  try {
    DriveApp.getFileById(fileId).setTrashed(true);
    return 'dipindah ke sampah';
  } catch (err) {
    return 'gagal dipindah';
  }
}

/**
 * Memastikan tab Log tersedia sebelum mencatat jejak penghapusan permanen.
 */
function getOrCreateLogSheet_(ss) {
  var sheet = ss.getSheetByName(SHEET_LOG);
  if (!sheet) {
    sheet = ensureSheetStructure_(ss, SHEET_LOG, HEADERS_LOG);
    formatSheetAppearance_(sheet, SHEET_LOG, HEADERS_LOG);
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS_LOG.length).setValues([HEADERS_LOG]);
  }
  return sheet;
}

/**
 * Menghapus permanen satu transaksi berstatus "batal" beserta seluruh baris Detail-nya
 * (HANYA Admin), mencatatnya ke tab Log, dan memindahkan foto bukti Drive ke Sampah.
 */
function handleDeleteTransaction_(session, payload) {
  assertRole_(session, ['admin']);

  var noPesanan = String(payload.no_pesanan || '').trim();
  if (!noPesanan) {
    return jsonError_('Nomor pesanan wajib diisi.');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Silakan coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
    var detailSheet = ss.getSheetByName(SHEET_DETAIL);
    if (!txSheet || txSheet.getLastRow() <= 1) {
      return jsonError_('Transaksi ' + noPesanan + ' tidak ditemukan.');
    }

    var txCol = getColumnMap_(txSheet);
    var cNo = (txCol.no_pesanan || 1) - 1;
    var cKasir = (txCol.kasir || 3) - 1;
    var cMetode = txCol.metode ? txCol.metode - 1 : -1;
    var cTotal = (txCol.total || 5) - 1;
    var cStatus = (txCol.status || 8) - 1;
    var cBukti = txCol.bukti ? txCol.bukti - 1 : -1;
    var cDiubah = txCol.diubah ? txCol.diubah - 1 : -1;

    var txRows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var foundRowNum = -1;
    var targetRow = null;

    for (var i = 0; i < txRows.length; i++) {
      if (String(txRows[i][cNo] || '').trim() === noPesanan) {
        foundRowNum = i + 2;
        targetRow = txRows[i];
        break;
      }
    }

    if (foundRowNum === -1) {
      return jsonError_('Transaksi ' + noPesanan + ' tidak ditemukan.');
    }

    var txStatus = String(targetRow[cStatus] || '').trim().toLowerCase() || 'aktif';
    if (txStatus !== 'batal') {
      return jsonError_('Batalkan pesanan ini dulu sebelum menghapus permanen.');
    }

    var kasir = String(targetRow[cKasir] || '').trim().toLowerCase();
    var metode = cMetode >= 0 ? (String(targetRow[cMetode] || '').trim().toLowerCase() || 'tunai') : 'tunai';
    var total = Math.round(Number(targetRow[cTotal]) || 0);
    var buktiLink = cBukti >= 0 ? String(targetRow[cBukti] || '').trim() : '';
    var diubah = cDiubah >= 0 ? String(targetRow[cDiubah] || '').trim() : '';

    // Jaga agar nomor pesanan terakhir tidak pernah mundur setelah dihapus permanen
    if (kasir === 'kasir1' || kasir === 'kasir2') {
      updateLastOrderProp_(kasir, extractOrderNumber_(noPesanan, getOrderPrefix_(kasir)));
    }

    // Kumpulkan nomor baris Detail yang cocok
    var detailRowsToDelete = [];
    if (detailSheet && detailSheet.getLastRow() > 1) {
      var dCol = getColumnMap_(detailSheet);
      var cdNo = (dCol.no_pesanan || 1) - 1;
      var dVals = detailSheet.getRange(2, 1, detailSheet.getLastRow() - 1, detailSheet.getLastColumn()).getValues();
      for (var d = 0; d < dVals.length; d++) {
        if (String(dVals[d][cdNo] || '').trim() === noPesanan) {
          detailRowsToDelete.push(d + 2);
        }
      }
    }

    // 1. Hapus baris Detail lalu Transaksi (dikelompokkan dari bawah ke atas)
    deleteRowIndicesGrouped_(detailSheet, detailRowsToDelete);
    deleteRowIndicesGrouped_(txSheet, [foundRowNum]);
    SpreadsheetApp.flush();

    // 2. Setelah perubahan Sheet selesai, pindahkan foto bukti Drive ke Sampah
    var fotoStatus = trashBuktiFile_(buktiLink);

    // 3. Catat ke tab Log
    var logSheet = getOrCreateLogSheet_(ss);
    var logCol = getColumnMap_(logSheet);
    var logColsCount = Math.max(logSheet.getLastColumn(), HEADERS_LOG.length);
    var ketText = (diubah ? 'Riwayat: ' + diubah + ' | ' : '') + 'Foto: ' + fotoStatus;
    var logRow = buildRowByColMap_(logCol, logColsCount, {
      waktu: formatTimestamp_(new Date()),
      aksi: 'hapus_permanen',
      no_pesanan: sanitizeForSheet_(noPesanan),
      kasir: kasir,
      metode: metode,
      total: total,
      oleh: 'admin',
      keterangan: sanitizeForSheet_(ketText)
    });
    logSheet.getRange(logSheet.getLastRow() + 1, 1, 1, logColsCount).setValues([logRow]);

    SpreadsheetApp.flush();

    var master = getMasterData_();
    var adminData = computeAdminData_(master);
    adminData.foto = fotoStatus;
    return jsonOk_(adminData);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menghapus permanen SEMUA transaksi berstatus "batal" beserta rincian Detail-nya
 * dalam satu LockService (HANYA Admin, wajib confirmText persis "HAPUS").
 */
function handleDeleteCancelledTransactions_(session, payload) {
  assertRole_(session, ['admin']);

  var confirmText = String(payload.confirmText || '');
  if (confirmText !== 'HAPUS') {
    return jsonError_('Konfirmasi gagal. Ketik "HAPUS" dengan huruf kapital.');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Silakan coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
    var detailSheet = ss.getSheetByName(SHEET_DETAIL);

    if (!txSheet || txSheet.getLastRow() <= 1) {
      var emptyData = computeAdminData_(getMasterData_());
      emptyData.jumlah = 0;
      emptyData.fotoGagalDipindah = 0;
      return jsonOk_(emptyData);
    }

    var txCol = getColumnMap_(txSheet);
    var cNo = (txCol.no_pesanan || 1) - 1;
    var cKasir = (txCol.kasir || 3) - 1;
    var cMetode = txCol.metode ? txCol.metode - 1 : -1;
    var cTotal = (txCol.total || 5) - 1;
    var cStatus = (txCol.status || 8) - 1;
    var cBukti = txCol.bukti ? txCol.bukti - 1 : -1;
    var cDiubah = txCol.diubah ? txCol.diubah - 1 : -1;

    var txRows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var cancelledItems = [];
    var cancelledNoSet = {};
    var txRowsToDelete = [];

    for (var i = 0; i < txRows.length; i++) {
      var noPesanan = String(txRows[i][cNo] || '').trim();
      if (!noPesanan) continue;
      var txStatus = String(txRows[i][cStatus] || '').trim().toLowerCase() || 'aktif';
      if (txStatus !== 'batal') continue;

      var kasir = String(txRows[i][cKasir] || '').trim().toLowerCase();
      var metode = cMetode >= 0 ? (String(txRows[i][cMetode] || '').trim().toLowerCase() || 'tunai') : 'tunai';
      var total = Math.round(Number(txRows[i][cTotal]) || 0);
      var buktiLink = cBukti >= 0 ? String(txRows[i][cBukti] || '').trim() : '';
      var diubah = cDiubah >= 0 ? String(txRows[i][cDiubah] || '').trim() : '';

      if (kasir === 'kasir1' || kasir === 'kasir2') {
        updateLastOrderProp_(kasir, extractOrderNumber_(noPesanan, getOrderPrefix_(kasir)));
      }

      cancelledNoSet[noPesanan] = true;
      txRowsToDelete.push(i + 2);
      cancelledItems.push({
        no_pesanan: noPesanan,
        kasir: kasir,
        metode: metode,
        total: total,
        buktiLink: buktiLink,
        diubah: diubah
      });
    }

    if (cancelledItems.length === 0) {
      var noCancelData = computeAdminData_(getMasterData_());
      noCancelData.jumlah = 0;
      noCancelData.fotoGagalDipindah = 0;
      return jsonOk_(noCancelData);
    }

    // Kumpulkan semua baris Detail milik transaksi batal
    var detailRowsToDelete = [];
    if (detailSheet && detailSheet.getLastRow() > 1) {
      var dCol = getColumnMap_(detailSheet);
      var cdNo = (dCol.no_pesanan || 1) - 1;
      var dVals = detailSheet.getRange(2, 1, detailSheet.getLastRow() - 1, detailSheet.getLastColumn()).getValues();
      for (var d = 0; d < dVals.length; d++) {
        var dNo = String(dVals[d][cdNo] || '').trim();
        if (cancelledNoSet[dNo]) {
          detailRowsToDelete.push(d + 2);
        }
      }
    }

    // 1. Hapus Detail & Transaksi secara berkelompok dari paling bawah ke atas
    deleteRowIndicesGrouped_(detailSheet, detailRowsToDelete);
    deleteRowIndicesGrouped_(txSheet, txRowsToDelete);
    SpreadsheetApp.flush();

    // 2. Pindahkan semua foto bukti Drive terkait ke Sampah dan bangun baris Log
    var logSheet = getOrCreateLogSheet_(ss);
    var logCol = getColumnMap_(logSheet);
    var logColsCount = Math.max(logSheet.getLastColumn(), HEADERS_LOG.length);
    var nowWaktu = formatTimestamp_(new Date());
    var logRows = [];
    var fotoGagalDipindah = 0;

    for (var k = 0; k < cancelledItems.length; k++) {
      var item = cancelledItems[k];
      var fotoStatus = trashBuktiFile_(item.buktiLink);
      if (fotoStatus === 'gagal dipindah') {
        fotoGagalDipindah++;
      }
      var ketText = (item.diubah ? 'Riwayat: ' + item.diubah + ' | ' : '') + 'Foto: ' + fotoStatus;
      logRows.push(buildRowByColMap_(logCol, logColsCount, {
        waktu: nowWaktu,
        aksi: 'hapus_permanen',
        no_pesanan: sanitizeForSheet_(item.no_pesanan),
        kasir: item.kasir,
        metode: item.metode,
        total: item.total,
        oleh: 'admin',
        keterangan: sanitizeForSheet_(ketText)
      }));
    }

    // SATU kali setValues untuk seluruh baris Log
    logSheet.getRange(logSheet.getLastRow() + 1, 1, logRows.length, logColsCount).setValues(logRows);
    SpreadsheetApp.flush();

    var master = getMasterData_();
    var adminData = computeAdminData_(master);
    adminData.jumlah = cancelledItems.length;
    adminData.fotoGagalDipindah = fotoGagalDipindah;
    return jsonOk_(adminData);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menghapus seluruh baris Transaksi & Detail (khusus Admin, konfirmasi kata "RESET").
 * Mengosongkan penghitung nomor pesanan (LAST_ORDER_K1, LAST_ORDER_K2) agar mulai 001 lagi.
 * TIDAK menyentuh penghitung ID (NEXT_TENANT_NO, NEXT_PRODUCT_NO), tab Log, maupun foto bukti di Drive.
 */
function handleResetData_(session, payload) {
  assertRole_(session, ['admin']);

  var confirmText = String(payload.confirmText || '').trim();
  if (confirmText !== 'RESET') {
    return jsonError_('Konfirmasi gagal. Ketik "RESET" dengan huruf kapital.');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Silakan coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
    var detailSheet = ss.getSheetByName(SHEET_DETAIL);

    if (txSheet && txSheet.getLastRow() > 1) {
      txSheet.deleteRows(2, txSheet.getLastRow() - 1);
    }
    if (detailSheet && detailSheet.getLastRow() > 1) {
      detailSheet.deleteRows(2, detailSheet.getLastRow() - 1);
    }

    var props = PropertiesService.getScriptProperties();
    props.deleteProperty(PROP_LAST_ORDER_K1);
    props.deleteProperty(PROP_LAST_ORDER_K2);
    props.deleteProperty('LAST_ORDER_IKH');
    props.deleteProperty('LAST_ORDER_AKH');

    SpreadsheetApp.flush();
    var master = getMasterData_();
    return jsonOk_(computeAdminData_(master));
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// UTILITAS & SANITASI
// ============================================================================

function sanitizeText_(val, maxLen) {
  if (val === null || val === undefined) return '';
  var s = String(val).replace(/[\r\n\t]+/g, ' ').trim();
  s = sanitizeForSheet_(s);
  if (maxLen && s.length > maxLen) {
    s = s.substring(0, maxLen).trim();
  }
  return s;
}

function sanitizeForSheet_(str) {
  var s = String(str || '').trim();
  while (s.length > 0 && (s.charAt(0) === '=' || s.charAt(0) === '+' || s.charAt(0) === '-' || s.charAt(0) === '@')) {
    s = s.substring(1).trim();
  }
  return s;
}

/**
 * Menambahkan entri catatan perubahan ke kolom diubah dengan pemisah " ; ".
 * Panjang total dibatasi maksimal 500 karakter dengan membuang entri tertua.
 */
function appendDiubahEntry_(existing, aksi, peran) {
  var waktu = formatTimestamp_(new Date());
  var entriBaru = waktu + ' | ' + String(aksi || '').trim() + ' oleh ' + String(peran || '').trim();
  var prev = existing === null || existing === undefined ? '' : String(existing).trim();

  var entries = [];
  if (prev) {
    var parts = prev.split(' ; ');
    for (var i = 0; i < parts.length; i++) {
      var trimmed = parts[i].trim();
      if (trimmed) entries.push(trimmed);
    }
  }
  entries.push(entriBaru);

  var combined = entries.join(' ; ');
  while (combined.length > 500 && entries.length > 1) {
    entries.shift();
    combined = entries.join(' ; ');
  }
  if (combined.length > 500) {
    combined = combined.substring(combined.length - 500);
  }
  return combined;
}

/**
 * Mengambil { batalOleh, batalPada } dari entri "batal oleh X" TERAKHIR pada catatan diubah.
 * Tahan terhadap format lama (satu entri tanpa pemisah) dan nilai kosong/non-string.
 */
function extractLastBatalInfo_(diubahText) {
  if (typeof diubahText !== 'string' || !diubahText.trim()) {
    return { batalOleh: '', batalPada: '' };
  }

  var parts = diubahText.split(' ; ');
  for (var i = parts.length - 1; i >= 0; i--) {
    var entry = parts[i].trim();
    if (!entry) continue;
    var match = /^(.*?)\s*\|\s*batal\s+oleh\s+(kasir1|kasir2|admin)\b/i.exec(entry);
    if (match) {
      return {
        batalOleh: match[2].toLowerCase(),
        batalPada: String(match[1] || '').trim()
      };
    }
    var roleOnlyMatch = /\bbatal\s+oleh\s+(kasir1|kasir2|admin)\b/i.exec(entry);
    if (roleOnlyMatch) {
      return {
        batalOleh: roleOnlyMatch[1].toLowerCase(),
        batalPada: ''
      };
    }
  }
  return { batalOleh: '', batalPada: '' };
}

function formatTimestamp_(date) {
  var tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
  return Utilities.formatDate(date, tz, 'yyyy-MM-dd HH:mm:ss');
}

function formatCellTime_(val) {
  if (val instanceof Date) {
    return formatTimestamp_(val);
  }
  return String(val || '').trim();
}

function jsonOk_(data) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, data: data }))
    .setMimeType(ContentService.MimeType.JSON);
}

function jsonError_(message) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: false, error: String(message || 'Terjadi kesalahan.') }))
    .setMimeType(ContentService.MimeType.JSON);
}
