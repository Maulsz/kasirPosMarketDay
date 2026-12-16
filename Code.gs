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
 *    - Fungsi `setupSheets` akan membuat 4 tab wajib (`Tenant`, `Produk`,
 *      `Transaksi`, `Detail`), menerapkan format tabel rapi, rumus VLOOKUP
 *      kolom `nama_tenant` di `Produk`, serta 2 tenant & beberapa produk contoh
 *      bila tab masih kosong.
 *    - CATATAN MIGRASI DARI VERSI LAMA: Jika spreadsheet Anda sudah memiliki
 *      4 tab dengan struktur kolom lama, hapus keempat tab lama tersebut dulu
 *      lalu jalankan `setupSheets` lagi.
 *
 * 4. ATUR 3 PASSWORD BERBEDA DI SCRIPT PROPERTIES (WAJIB)
 *    - Klik ikon roda gigi `Project Settings` (Setelan Proyek) di menu kiri.
 *    - Gulir ke bawah ke bagian `Script Properties` -> klik `Add script property`.
 *    - Tambahkan 3 properti berikut satu per satu (perhatikan huruf besarnya):
 *        1) Property: PASS_IKHWAN  | Value: (password unik untuk Kasir Ikhwan)
 *        2) Property: PASS_AKHWAT  | Value: (password unik untuk Kasir Akhwat)
 *        3) Property: PASS_ADMIN   | Value: (password unik untuk Admin)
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
 *    - Setiap kali mengedit `Code.gs`, Anda WAJIB melakukan:
 *      `Deploy` > `Manage deployments` > klik ikon pensil (Edit) >
 *      pada dropdown `Version` pilih `New version` > klik `Deploy`.
 *    - URL Web App akan tetap sama, jadi `js/config.js` tidak perlu diubah lagi.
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
 *      Periksa `Project Settings > Script Properties`, pastikan `PASS_IKHWAN`,
 *      `PASS_AKHWAT`, dan `PASS_ADMIN` ketiganya terisi dan nilainya berbeda.
 *    - Data tenant/produk tidak muncul setelah diedit langsung di Sheet:
 *      Backend memakai CacheService agar cepat. Edit lewat aplikasi (atau
 *      jalankan fungsi `hapusCacheMaster` di editor Apps Script).
 *
 * ============================================================================
 */

// ============================================================================
// KONFIGURASI (UBAH SESUAI KEBUTUHAN ACARA ANDA)
// ============================================================================

var SPREADSHEET_ID = "";   // ID spreadsheet. Ambil dari URL: https://docs.google.com/spreadsheets/d/ID_ADA_DI_SINI/edit . Kosongkan jika script dibuat dari Extensions > Apps Script di dalam spreadsheet itu.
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

var HEADERS_TENANT = ['id', 'nama', 'area'];
var HEADERS_PRODUK = ['id', 'id_tenant', 'nama_tenant', 'nama', 'harga'];
var HEADERS_TRANSAKSI = ['no_pesanan', 'waktu', 'kasir', 'total', 'bayar', 'kembalian', 'status'];
var HEADERS_DETAIL = ['no_pesanan', 'id_tenant', 'nama_tenant', 'id_produk', 'nama_produk', 'harga', 'qty', 'subtotal'];

var PROP_NEXT_TENANT = 'NEXT_TENANT_NO';
var PROP_NEXT_PRODUCT = 'NEXT_PRODUCT_NO';

var CACHE_MASTER_KEY = 'md_master_data_v2';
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
        harga: 5000
      }),
      buildRowByColMap_(pColMap, pCols, {
        id: 'P002',
        id_tenant: 'T001',
        nama_tenant: buildProductTenantFormula_(3, pColMap, tMap),
        nama: 'Nasi Bakar Ayam',
        harga: 15000
      }),
      buildRowByColMap_(pColMap, pCols, {
        id: 'P003',
        id_tenant: 'T002',
        nama_tenant: buildProductTenantFormula_(4, pColMap, tMap),
        nama: 'Dimsum Mentai (4 pcs)',
        harga: 12000
      }),
      buildRowByColMap_(pColMap, pCols, {
        id: 'P004',
        id_tenant: 'T002',
        nama_tenant: buildProductTenantFormula_(5, pColMap, tMap),
        nama: 'Jus Mangga Segar',
        harga: 8000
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

  // Pastikan penghitung ID monotonik sudah terinisialisasi dari data awal
  ensureSequenceFloor_(ss, PROP_NEXT_TENANT, 'T');
  ensureSequenceFloor_(ss, PROP_NEXT_PRODUCT, 'P');

  hapusCacheMaster();
  Logger.log('Setup dan pemformatan 4 tab selesai.');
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
 * Jika terdeteksi header struktur lama, menghentikan proses tanpa menimpa data.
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

  // Pastikan seluruh kolom wajib ada di baris 1 dan jumlah kolom sesuai
  var colMap = getColumnMap_(sheet);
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
  var tabColor = (sheetName === SHEET_TENANT || sheetName === SHEET_PRODUK) ? '#0F5C4D' : '#27364F';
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
    status: 90,
    no_pesanan: 110,
    waktu: 160,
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

    if (colKey === 'id' || colKey === 'id_tenant' || colKey === 'id_produk' || colKey === 'area' || colKey === 'kasir' || colKey === 'status' || colKey === 'no_pesanan' || colKey === 'waktu') {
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
        .requireValueInList(['ikhwan', 'akhwat'], true)
        .setAllowInvalid(false)
        .build();
      sheet.getRange(2, colMap.kasir, dataRowCount, 1).setDataValidation(kasirRule);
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
      case 'saveTransaction':
        return handleSaveTransaction_(session, payload);
      case 'saveTenant':
        return handleSaveTenant_(session, payload);
      case 'saveProduct':
        return handleSaveProduct_(session, payload);
      case 'deleteProduct':
        return handleDeleteProduct_(session, payload);
      case 'deleteTenant':
        return handleDeleteTenant_(session, payload);
      case 'getAdminData':
        return handleGetAdminData_(session);
      case 'cancelTransaction':
        return handleCancelTransaction_(session, payload);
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
  var passIkhwan = props.getProperty('PASS_IKHWAN');
  var passAkhwat = props.getProperty('PASS_AKHWAT');
  var passAdmin = props.getProperty('PASS_ADMIN');

  var missingProps = [];
  if (!passIkhwan) missingProps.push('PASS_IKHWAN');
  if (!passAkhwat) missingProps.push('PASS_AKHWAT');
  if (!passAdmin) missingProps.push('PASS_ADMIN');

  if (missingProps.length > 0) {
    return jsonError_(
      'Konfigurasi password belum lengkap di Script Properties. Properti yang belum diisi: ' +
      missingProps.join(', ') + '.'
    );
  }

  var sameIA = constantTimeEquals_(passIkhwan, passAkhwat);
  var sameIAd = constantTimeEquals_(passIkhwan, passAdmin);
  var sameAAd = constantTimeEquals_(passAkhwat, passAdmin);
  if (sameIA || sameIAd || sameAAd) {
    return jsonError_('Password Ikhwan/Akhwat/Admin tidak boleh sama, periksa Script Properties');
  }

  var matchIkhwan = constantTimeEquals_(password, passIkhwan);
  var matchAkhwat = constantTimeEquals_(password, passAkhwat);
  var matchAdmin = constantTimeEquals_(password, passAdmin);

  var role = '';
  if (matchIkhwan) role = 'ikhwan';
  if (matchAkhwat) role = 'akhwat';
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
    if (!session || (session.role !== 'ikhwan' && session.role !== 'akhwat' && session.role !== 'admin')) {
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

  for (var i = 0; i < rows.length; i++) {
    var id = String(rows[i][cId] || '').trim();
    if (!id) continue;
    list.push({
      id: id,
      id_tenant: String(rows[i][cTenant] || '').trim(),
      nama: String(rows[i][cNama] || '').trim(),
      harga: Math.round(Number(rows[i][cHarga]) || 0),
      _row: i + 2
    });
  }
  return list;
}

/**
 * Menyusun data awal sesuai peran pengguna.
 * Untuk kasir: HANYA mengirimkan tenant & produk di area kasir itu sendiri.
 */
function buildBootstrapPayload_(role) {
  var master = getMasterData_();

  if (role === 'admin') {
    return computeAdminData_(master);
  }

  var visibleTenantIds = {};
  var filteredTenants = [];

  for (var i = 0; i < master.tenants.length; i++) {
    var t = master.tenants[i];
    if (t.area !== role) continue;
    visibleTenantIds[t.id] = true;
    filteredTenants.push({
      id: t.id,
      nama: t.nama,
      area: t.area
    });
  }

  var filteredProducts = [];
  for (var j = 0; j < master.products.length; j++) {
    var p = master.products[j];
    if (visibleTenantIds[p.id_tenant]) {
      filteredProducts.push({
        id: p.id,
        id_tenant: p.id_tenant,
        nama: p.nama,
        harga: p.harga
      });
    }
  }

  var ss = getSpreadsheet_();
  var cashierStats = getCashierStatsAndRecent_(ss, role);

  return {
    config: master.config,
    tenants: filteredTenants,
    products: filteredProducts,
    lastOrderNumber: cashierStats.lastOrderNumber,
    cashierSummary: cashierStats.summary,
    recentTransactions: cashierStats.recentTransactions
  };
}

/**
 * Menghitung nomor pesanan terakhir, ringkasan kasir, dan maks 10 pesanan terakhir milik kasir.
 * Membaca kolom lewat getColumnMap_(sheet).
 */
function getCashierStatsAndRecent_(ss, role) {
  var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
  var detailSheet = ss.getSheetByName(SHEET_DETAIL);
  var prefix = role === 'ikhwan' ? 'IKH-' : 'AKH-';

  var lastOrderNumber = 0;
  var jumlahPesanan = 0;
  var totalUang = 0;
  var ownTransactions = [];

  if (txSheet && txSheet.getLastRow() > 1) {
    var txCol = getColumnMap_(txSheet);
    var txRows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var cNo = (txCol.no_pesanan || 1) - 1;
    var cWaktu = (txCol.waktu || 2) - 1;
    var cKasir = (txCol.kasir || 3) - 1;
    var cTotal = (txCol.total || 4) - 1;
    var cBayar = (txCol.bayar || 5) - 1;
    var cKembali = (txCol.kembalian || 6) - 1;
    var cStatus = (txCol.status || 7) - 1;

    for (var i = 0; i < txRows.length; i++) {
      var noPesanan = String(txRows[i][cNo] || '').trim();
      if (!noPesanan) continue;

      if (noPesanan.indexOf(prefix) === 0) {
        var numPart = parseInt(noPesanan.substring(prefix.length), 10);
        if (!isNaN(numPart) && numPart > lastOrderNumber) {
          lastOrderNumber = numPart;
        }
      }

      var kasir = String(txRows[i][cKasir] || '').trim().toLowerCase();
      var txStatus = String(txRows[i][cStatus] || '').trim().toLowerCase() || 'aktif';
      var total = Math.round(Number(txRows[i][cTotal]) || 0);
      var bayar = Math.round(Number(txRows[i][cBayar]) || 0);
      var kembalian = Math.round(Number(txRows[i][cKembali]) || 0);
      var waktu = formatCellTime_(txRows[i][cWaktu]);

      if (kasir === role) {
        if (txStatus === 'aktif') {
          jumlahPesanan += 1;
          totalUang += total;
        }
        ownTransactions.push({
          no_pesanan: noPesanan,
          waktu: waktu,
          kasir: kasir,
          total: total,
          bayar: bayar,
          kembalian: kembalian,
          status: txStatus,
          items: []
        });
      }
    }
  }

  var recent = ownTransactions.slice(-10).reverse();
  if (recent.length > 0 && detailSheet && detailSheet.getLastRow() > 1) {
    var recentMap = {};
    for (var r = 0; r < recent.length; r++) {
      recentMap[recent[r].no_pesanan] = recent[r];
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
      if (recentMap[dNo]) {
        recentMap[dNo].items.push({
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
      totalUang: totalUang
    },
    recentTransactions: recent
  };
}

// ============================================================================
// TRANSAKSI KASIR (IDEMPOTEN, VALIDASI HARGA DI SERVER, LOCK + BATCH WRITE)
// ============================================================================

function handleSaveTransaction_(session, payload) {
  assertRole_(session, ['ikhwan', 'akhwat']);

  var role = session.role;
  var expectedPrefix = role === 'ikhwan' ? 'IKH-' : 'AKH-';
  var noPesanan = sanitizeText_(payload.no_pesanan, 30);

  if (!noPesanan || noPesanan.indexOf(expectedPrefix) !== 0) {
    return jsonError_('Nomor pesanan tidak valid untuk kasir ' + role + '.');
  }
  if (!/^(IKH|AKH)-\d{3,}$/.test(noPesanan)) {
    return jsonError_('Format nomor pesanan harus seperti ' + expectedPrefix + '001.');
  }

  var rawItems = payload.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return jsonError_('Keranjang pesanan kosong.');
  }
  if (rawItems.length > 100) {
    return jsonError_('Jumlah jenis item dalam satu transaksi terlalu banyak.');
  }

  var bayar = Number(payload.bayar);
  if (!isFinite(bayar) || Math.floor(bayar) !== bayar || bayar < 0 || bayar > 1000000000) {
    return jsonError_('Nominal uang diterima harus berupa bilangan bulat Rupiah yang valid.');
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
    if (tenant.area !== role) {
      return jsonError_('Produk "' + prod.nama + '" berasal dari area lain dan tidak dapat dipesan di kasir ' + role + '.');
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

  if (bayar < totalServer) {
    return jsonError_('Uang diterima kurang. Total belanja adalah Rp ' + totalServer + '.');
  }
  var kembalianServer = bayar - totalServer;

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
    var txLastRow = txSheet.getLastRow();
    if (txLastRow > 1 && txCol.no_pesanan) {
      var existingNumbers = txSheet.getRange(2, txCol.no_pesanan, txLastRow - 1, 1).getValues();
      for (var r = 0; r < existingNumbers.length; r++) {
        if (String(existingNumbers[r][0] || '').trim() === noPesanan) {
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
      total: totalServer,
      bayar: bayar,
      kembalian: kembalianServer,
      status: 'aktif'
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

    SpreadsheetApp.flush();

    var updatedStats = getCashierStatsAndRecent_(ss, role);
    return jsonOk_({
      duplicate: false,
      transaksi: {
        no_pesanan: noPesanan,
        waktu: waktuStr,
        kasir: role,
        total: totalServer,
        bayar: bayar,
        kembalian: kembalianServer,
        status: 'aktif',
        items: validatedItems
      },
      summary: updatedStats.summary
    });
  } finally {
    lock.releaseLock();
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
  assertRole_(session, ['ikhwan', 'akhwat', 'admin']);

  var id = String(payload.id || '').trim();
  var nama = sanitizeText_(payload.nama, 80);
  var area = String(payload.area || '').trim().toLowerCase();

  if (!nama) {
    return jsonError_('Nama tenant wajib diisi.');
  }
  if (session.role !== 'admin') {
    area = session.role;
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
      if (session.role !== 'admin' && target.area !== session.role) {
        return jsonError_('Akses ditolak: Kasir tidak boleh mengubah tenant dari area lain.');
      }
      var finalArea = session.role === 'admin' ? area : target.area;
      var editRow = buildRowByColMap_(colMap, numCols, {
        id: target.id,
        nama: cleanName,
        area: finalArea
      });
      sheet.getRange(target._row, 1, 1, numCols).setValues([editRow]);
      savedTenant = { id: target.id, nama: cleanName, area: finalArea };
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

    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({ tenant: savedTenant });
  } finally {
    lock.releaseLock();
  }
}

function handleSaveProduct_(session, payload) {
  assertRole_(session, ['ikhwan', 'akhwat', 'admin']);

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
  if (session.role !== 'admin' && targetTenant.area !== session.role) {
    return jsonError_('Akses ditolak: Anda hanya dapat mengelola produk tenant di area Anda.');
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
    var pColMap = getColumnMap_(sheet);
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
      var oldTenant = tenantMap[targetProd.id_tenant];
      if (session.role !== 'admin' && (!oldTenant || oldTenant.area !== session.role)) {
        return jsonError_('Akses ditolak: Anda tidak dapat mengubah produk dari area lain.');
      }
      // Pertahankan rumus VLOOKUP pada kolom nama_tenant (tidak menulis nilai manual)
      var editRow = buildRowByColMap_(pColMap, numCols, {
        id: targetProd.id,
        id_tenant: idTenant,
        nama_tenant: buildProductTenantFormula_(targetProd._row, pColMap, tColMap),
        nama: cleanName,
        harga: harga
      });
      sheet.getRange(targetProd._row, 1, 1, numCols).setValues([editRow]);
      savedProd = { id: targetProd.id, id_tenant: idTenant, nama: cleanName, harga: harga };
    } else {
      var newId = getNextSequenceId_(ss, PROP_NEXT_PRODUCT, 'P');
      var nextRow = sheet.getLastRow() + 1;
      var newRow = buildRowByColMap_(pColMap, numCols, {
        id: newId,
        id_tenant: idTenant,
        nama_tenant: buildProductTenantFormula_(nextRow, pColMap, tColMap),
        nama: cleanName,
        harga: harga
      });
      sheet.getRange(nextRow, 1, 1, numCols).setValues([newRow]);
      savedProd = { id: newId, id_tenant: idTenant, nama: cleanName, harga: harga };
    }

    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({ product: savedProd });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menghapus baris produk secara permanen dari sheet Produk.
 */
function handleDeleteProduct_(session, payload) {
  assertRole_(session, ['ikhwan', 'akhwat', 'admin']);

  var id = String(payload.id || '').trim();
  if (!id) {
    return jsonError_('ID produk wajib diisi.');
  }

  var cachedMaster = getMasterData_();
  var tenantMap = {};
  for (var t = 0; t < cachedMaster.tenants.length; t++) {
    tenantMap[cachedMaster.tenants[t].id] = cachedMaster.tenants[t];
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

    var prodTenant = tenantMap[targetProd.id_tenant];
    if (!prodTenant) {
      var tenantsFresh = readTenants_(ss);
      for (var tf = 0; tf < tenantsFresh.length; tf++) {
        if (tenantsFresh[tf].id === targetProd.id_tenant) {
          prodTenant = tenantsFresh[tf];
          break;
        }
      }
    }
    if (session.role !== 'admin' && (!prodTenant || prodTenant.area !== session.role)) {
      return jsonError_('Akses ditolak: Anda hanya dapat menghapus produk di area Anda.');
    }

    ensureSequenceFloor_(ss, PROP_NEXT_PRODUCT, 'P');
    prodSheet.deleteRow(targetProd._row);

    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({
      deletedTenantIds: [],
      deletedProductIds: [id]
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
  assertRole_(session, ['ikhwan', 'akhwat', 'admin']);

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
    if (session.role !== 'admin' && targetTenant.area !== session.role) {
      return jsonError_('Akses ditolak: Anda hanya dapat menghapus tenant di area Anda.');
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

    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({
      mode: mode,
      tenantId: id,
      deletedTenantIds: deletedTenantIds,
      deletedProductIds: deletedProductIds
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
    return { id: p.id, id_tenant: p.id_tenant, nama: p.nama, harga: p.harga };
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
  var uangKasirIkhwan = 0;
  var uangKasirAkhwat = 0;
  var pesananIkhwan = 0;
  var pesananAkhwat = 0;

  var activeTxSet = {};
  var txMap = {};
  var transactions = [];

  if (txSheet && txSheet.getLastRow() > 1) {
    var txCol = getColumnMap_(txSheet);
    var txRows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var cNo = (txCol.no_pesanan || 1) - 1;
    var cWaktu = (txCol.waktu || 2) - 1;
    var cKasir = (txCol.kasir || 3) - 1;
    var cTotal = (txCol.total || 4) - 1;
    var cBayar = (txCol.bayar || 5) - 1;
    var cKembali = (txCol.kembalian || 6) - 1;
    var cStatus = (txCol.status || 7) - 1;

    for (var r = 0; r < txRows.length; r++) {
      var noPesanan = String(txRows[r][cNo] || '').trim();
      if (!noPesanan) continue;
      var waktu = formatCellTime_(txRows[r][cWaktu]);
      var kasir = String(txRows[r][cKasir] || '').trim().toLowerCase();
      var total = Math.round(Number(txRows[r][cTotal]) || 0);
      var bayar = Math.round(Number(txRows[r][cBayar]) || 0);
      var kembalian = Math.round(Number(txRows[r][cKembali]) || 0);
      var txStatus = String(txRows[r][cStatus] || '').trim().toLowerCase() || 'aktif';

      var txObj = {
        no_pesanan: noPesanan,
        waktu: waktu,
        kasir: kasir,
        total: total,
        bayar: bayar,
        kembalian: kembalian,
        status: txStatus,
        items: []
      };
      transactions.push(txObj);
      txMap[noPesanan] = txObj;

      if (txStatus === 'aktif') {
        activeTxSet[noPesanan] = true;
        totalPesanan += 1;
        totalUangMasuk += total;
        if (kasir === 'ikhwan') {
          uangKasirIkhwan += total;
          pesananIkhwan += 1;
        } else if (kasir === 'akhwat') {
          uangKasirAkhwat += total;
          pesananAkhwat += 1;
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
          var inferArea = '-';
          if (txMap[dNo] && (txMap[dNo].kasir === 'ikhwan' || txMap[dNo].kasir === 'akhwat')) {
            inferArea = txMap[dNo].kasir;
          }
          tenantRecapMap[idTenant] = {
            id: idTenant,
            nama: namaTenantDetail || idTenant,
            area: inferArea,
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
    tenants: tenants,
    products: products,
    recap: {
      totalPesanan: totalPesanan,
      totalUangMasuk: totalUangMasuk,
      uangKasirIkhwan: uangKasirIkhwan,
      uangKasirAkhwat: uangKasirAkhwat,
      pesananIkhwan: pesananIkhwan,
      pesananAkhwat: pesananAkhwat,
      perTenant: perTenant,
      diperbaruiPada: formatTimestamp_(new Date())
    },
    transactions: transactions.reverse()
  };
}

function handleCancelTransaction_(session, payload) {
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
    var cStatusColNum = txCol.status || 7;
    var rows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, txSheet.getLastColumn()).getValues();
    var foundRow = -1;
    var currentStatus = '';

    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][cNo] || '').trim() === noPesanan) {
        foundRow = i + 2;
        currentStatus = String(rows[i][cStatusColNum - 1] || '').trim().toLowerCase();
        break;
      }
    }

    if (foundRow === -1) {
      return jsonError_('Transaksi ' + noPesanan + ' tidak ditemukan.');
    }
    if (currentStatus === 'batal') {
      return jsonError_('Transaksi ' + noPesanan + ' sudah berstatus batal.');
    }

    txSheet.getRange(foundRow, cStatusColNum).setValue('batal');
    SpreadsheetApp.flush();

    var master = getMasterData_();
    return jsonOk_(computeAdminData_(master));
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menghapus seluruh baris Transaksi & Detail (khusus Admin, konfirmasi kata "RESET").
 * TIDAK menyentuh penghitung ID (NEXT_TENANT_NO, NEXT_PRODUCT_NO).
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
