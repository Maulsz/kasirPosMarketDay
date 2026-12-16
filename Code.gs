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
 * 3. JALANKAN FUNGSI `setupSheets` UNTUK MEMBUAT TAB & DATA CONTOH
 *    - Di toolbar atas editor Apps Script, pada dropdown pemilihan fungsi
 *      (di sebelah tombol Debug/Run), pilih fungsi: `setupSheets`.
 *    - Klik tombol `Run`.
 *    - Saat diminta izin akses (Authorization required), klik `Review permissions`.
 *    - Pilih akun Google Anda.
 *    - Jika muncul peringatan "Google hasn't verified this app":
 *      Klik tulisan `Advanced` (Lanjutan) di kiri bawah -> klik
 *      `Go to Market Day API (unsafe)` -> klik `Allow` (Izinkan).
 *    - Fungsi `setupSheets` akan membuat 4 tab wajib (`Tenant`, `Produk`,
 *      `Transaksi`, `Detail`), mengisi header, serta 2 tenant & beberapa
 *      produk contoh agar aplikasi bisa langsung diuji.
 *    - Fungsi `setupSheets` aman dijalankan ulang kapan saja dan tidak akan
 *      menimpa data yang sudah ada.
 *
 * 4. ATUR 3 PASSWORD BERBEDA DI SCRIPT PROPERTIES (WAJIB!)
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
 *        - Description     : Rilis awal Market Day POS
 *        - Execute as      : Me (email Anda)
 *        - Who has access  : Anyone (WAJIB "Anyone" agar frontend static bisa akses)
 *    - Klik `Deploy`.
 *    - Salin `Web app URL` yang muncul (harus berakhiran `/exec`).
 *    - INGAT: Link deploy (`/exec`) TIDAK diisi di dalam `Code.gs`, melainkan
 *      ditempel di file `js/config.js` pada proyek frontend!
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
 *    - Perubahan kode di editor (termasuk ubah `NAMA_EVENT` atau
 *      `KASIR_LIHAT_SEMUA_TENANT`) TIDAK otomatis aktif di URL Web App!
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
var KASIR_LIHAT_SEMUA_TENANT = true;   // true = kasir bisa menerima pesanan ke tenant mana pun. false = kasir hanya melihat tenant areanya.
var LOGIN_MAX_ATTEMPTS = 10;   // Batas maksimal percobaan password salah secara global sebelum dikunci sementara.
var LOGIN_WINDOW_SECONDS = 300;   // Durasi jendela penguncian login gagal dalam detik (300 detik = 5 menit).

// ============================================================================
// KONSTANTA INTERNAL SISTEM
// ============================================================================

// Nama-nama tab Google Sheets (4 tab wajib)
var SHEET_TENANT = 'Tenant';
var SHEET_PRODUK = 'Produk';
var SHEET_TRANSAKSI = 'Transaksi';
var SHEET_DETAIL = 'Detail';

// Kunci CacheService & batas waktu sesi/lock
var CACHE_MASTER_KEY = 'md_master_data_v1';
var CACHE_MASTER_TTL = 3600; // 1 jam (dihapus otomatis setiap ada perubahan master data)
var TOKEN_TTL_SECONDS = 21600; // 6 jam
var LOCK_TIMEOUT_MS = 10000; // 10 detik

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
 * Menyiapkan seluruh tab Google Sheets (4 tab), header, dan data contoh.
 * Aman dijalankan berulang kali: tab/data yang sudah ada tidak akan ditimpa.
 */
function setupSheets() {
  var ss = getSpreadsheet_();

  // 1. Tab Tenant
  var tenantSheet = ensureSheetWithHeaders_(ss, SHEET_TENANT, ['id', 'nama', 'area', 'status']);
  if (tenantSheet.getLastRow() <= 1) {
    var contohTenant = [
      ['T001', 'Kedai Ikhwan Jaya', 'ikhwan', 'aktif'],
      ['T002', 'Dapur Akhwat Berkah', 'akhwat', 'aktif']
    ];
    tenantSheet.getRange(2, 1, contohTenant.length, 4).setValues(contohTenant);
  }

  // 2. Tab Produk
  var produkSheet = ensureSheetWithHeaders_(ss, SHEET_PRODUK, ['id', 'id_tenant', 'nama', 'harga', 'status']);
  if (produkSheet.getLastRow() <= 1) {
    var contohProduk = [
      ['P001', 'T001', 'Es Teh Manis', 5000, 'aktif'],
      ['P002', 'T001', 'Nasi Bakar Ayam', 15000, 'aktif'],
      ['P003', 'T002', 'Dimsum Mentai (4 pcs)', 12000, 'aktif'],
      ['P004', 'T002', 'Jus Mangga Segar', 8000, 'aktif']
    ];
    produkSheet.getRange(2, 1, contohProduk.length, 5).setValues(contohProduk);
  }

  // 3. Tab Transaksi
  ensureSheetWithHeaders_(ss, SHEET_TRANSAKSI, [
    'no_pesanan', 'waktu', 'kasir', 'total', 'bayar', 'kembalian', 'status'
  ]);

  // 4. Tab Detail
  ensureSheetWithHeaders_(ss, SHEET_DETAIL, [
    'no_pesanan', 'id_tenant', 'id_produk', 'nama_produk', 'harga', 'qty', 'subtotal'
  ]);

  // Hapus cache master agar perubahan langsung terbaca
  hapusCacheMaster();
  Logger.log('Setup selesai. Semua 4 tab siap digunakan.');
}

/**
 * Fungsi bantu manual untuk menghapus cache master data jika mengedit Sheet langsung.
 */
function hapusCacheMaster() {
  CacheService.getScriptCache().remove(CACHE_MASTER_KEY);
}

/**
 * Memastikan sheet ada dan memiliki header yang tepat pada baris pertama.
 */
function ensureSheetWithHeaders_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  } else {
    // Pastikan header baris 1 terisi jika baris 1 kosong
    var firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    var allEmpty = firstRow.every(function (cell) {
      return String(cell).trim() === '';
    });
    if (allEmpty) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

/**
 * Endpoint GET hanya untuk pengecekan koneksi (?action=ping).
 */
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

/**
 * Endpoint POST tunggal untuk seluruh komunikasi aplikasi.
 */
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

    // Aksi tanpa token: hanya ping dan login
    if (action === 'ping') {
      return jsonOk_({
        status: 'ok',
        waktu: formatTimestamp_(new Date())
      });
    }

    if (action === 'login') {
      return handleLogin_(payload);
    }

    // Semua aksi selain ping & login WAJIB membawa token valid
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
      case 'toggleStatus':
        return handleToggleStatus_(session, payload);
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

/**
 * Membandingkan dua string dengan waktu konstan (loop XOR karakter)
 * untuk mencegah timing side-channel attack.
 */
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

/**
 * Mengecek login hanya dari password (tanpa input peran dari klien):
 * - Membandingkan terhadap PASS_IKHWAN, PASS_AKHWAT, PASS_ADMIN di Script Properties.
 * - Memastikan ketiga properti terisi dan nilainya berbeda satu sama lain.
 * - Membatasi percobaan gagal secara global (maks LOGIN_MAX_ATTEMPTS per LOGIN_WINDOW_SECONDS).
 * - Mengembalikan token acak dan seluruh data bootstrap.
 */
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

  // Ketiga password wajib berbeda satu sama lain
  var sameIA = constantTimeEquals_(passIkhwan, passAkhwat);
  var sameIAd = constantTimeEquals_(passIkhwan, passAdmin);
  var sameAAd = constantTimeEquals_(passAkhwat, passAdmin);
  if (sameIA || sameIAd || sameAAd) {
    return jsonError_('Password Ikhwan/Akhwat/Admin tidak boleh sama, periksa Script Properties');
  }

  // Bandingkan terhadap seluruh password dengan waktu konstan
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

  // Login berhasil: reset catatan gagal global & buat token acak (minimal 2 UUID digabung)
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

/**
 * Menghapus token sesi saat logout.
 */
function handleLogout_(token) {
  if (token) {
    CacheService.getScriptCache().remove('token_' + token);
  }
  return jsonOk_({ loggedOut: true });
}

/**
 * Mengambil ulang data bootstrap menggunakan token yang masih valid (saat refresh kasir).
 */
function handleBootstrap_(session) {
  var data = buildBootstrapPayload_(session.role);
  data.role = session.role;
  return jsonOk_(data);
}

/**
 * Memvalidasi token dari CacheService dan mengembalikan objek sesi { role }.
 */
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

/**
 * Memastikan peran pengguna termasuk dalam daftar peran yang diizinkan.
 */
function assertRole_(session, allowedRoles) {
  if (!session || allowedRoles.indexOf(session.role) === -1) {
    throw new Error('Akses ditolak: Anda tidak memiliki izin untuk melakukan aksi ini.');
  }
}

// ============================================================================
// PEMBACAAN DATA & CACHE MASTER
// ============================================================================

/**
 * Mengembalikan konfigurasi aplikasi langsung dari konstanta di bagian atas Code.gs.
 */
function getAppConfig_() {
  return {
    nama_event: String(NAMA_EVENT || 'Market Day').trim() || 'Market Day',
    kasir_lihat_semua_tenant: KASIR_LIHAT_SEMUA_TENANT ? 'ya' : 'tidak'
  };
}

/**
 * Membaca data Tenant & Produk dengan dukungan CacheService,
 * serta menggabungkan konfigurasi langsung dari konstanta Code.gs.
 */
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
    // Batas ukuran CacheService per key adalah 100 KB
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
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    var id = String(rows[i][0]).trim();
    if (!id) continue;
    list.push({
      id: id,
      nama: String(rows[i][1]).trim(),
      area: String(rows[i][2]).trim().toLowerCase(),
      status: String(rows[i][3]).trim().toLowerCase() || 'aktif',
      _row: i + 2
    });
  }
  return list;
}

function readProducts_(ss) {
  var sheet = ss.getSheetByName(SHEET_PRODUK);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues();
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    var id = String(rows[i][0]).trim();
    if (!id) continue;
    list.push({
      id: id,
      id_tenant: String(rows[i][1]).trim(),
      nama: String(rows[i][2]).trim(),
      harga: Math.round(Number(rows[i][3]) || 0),
      status: String(rows[i][4]).trim().toLowerCase() || 'aktif',
      _row: i + 2
    });
  }
  return list;
}

/**
 * Menyusun data awal sesuai peran pengguna setelah login/refresh.
 */
function buildBootstrapPayload_(role) {
  var master = getMasterData_();

  if (role === 'admin') {
    var adminData = computeAdminData_(master);
    return adminData;
  }

  // Untuk kasir (ikhwan / akhwat)
  var lihatSemua = String(master.config.kasir_lihat_semua_tenant || 'ya').toLowerCase() === 'ya';
  var visibleTenantIds = {};
  var filteredTenants = [];

  for (var i = 0; i < master.tenants.length; i++) {
    var t = master.tenants[i];
    if (t.status === 'dihapus') continue;
    // Kasir selalu menerima tenant areanya sendiri (aktif & nonaktif, untuk tab Kelola),
    // dan tenant aktif area lain jika kasir_lihat_semua_tenant = ya
    var isOwnArea = t.area === role;
    var isOtherActive = lihatSemua && t.status === 'aktif';
    if (isOwnArea || isOtherActive) {
      visibleTenantIds[t.id] = true;
      filteredTenants.push({
        id: t.id,
        nama: t.nama,
        area: t.area,
        status: t.status
      });
    }
  }

  var filteredProducts = [];
  for (var j = 0; j < master.products.length; j++) {
    var p = master.products[j];
    if (p.status === 'dihapus') continue;
    if (visibleTenantIds[p.id_tenant]) {
      filteredProducts.push({
        id: p.id,
        id_tenant: p.id_tenant,
        nama: p.nama,
        harga: p.harga,
        status: p.status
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
    var txRows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, 7).getValues();
    for (var i = 0; i < txRows.length; i++) {
      var noPesanan = String(txRows[i][0]).trim();
      if (!noPesanan) continue;

      if (noPesanan.indexOf(prefix) === 0) {
        var numPart = parseInt(noPesanan.substring(prefix.length), 10);
        if (!isNaN(numPart) && numPart > lastOrderNumber) {
          lastOrderNumber = numPart;
        }
      }

      var kasir = String(txRows[i][2]).trim().toLowerCase();
      var status = String(txRows[i][6]).trim().toLowerCase() || 'aktif';
      var total = Math.round(Number(txRows[i][3]) || 0);
      var bayar = Math.round(Number(txRows[i][4]) || 0);
      var kembalian = Math.round(Number(txRows[i][5]) || 0);
      var waktu = formatCellTime_(txRows[i][1]);

      if (kasir === role) {
        if (status === 'aktif') {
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
          status: status,
          items: []
        });
      }
    }
  }

  // Ambil maks 10 transaksi terakhir (urutan terbaru di atas)
  var recent = ownTransactions.slice(-10).reverse();
  if (recent.length > 0 && detailSheet && detailSheet.getLastRow() > 1) {
    var recentMap = {};
    for (var r = 0; r < recent.length; r++) {
      recentMap[recent[r].no_pesanan] = recent[r];
    }
    var detailRows = detailSheet.getRange(2, 1, detailSheet.getLastRow() - 1, 7).getValues();
    for (var d = 0; d < detailRows.length; d++) {
      var dNo = String(detailRows[d][0]).trim();
      if (recentMap[dNo]) {
        recentMap[dNo].items.push({
          id_tenant: String(detailRows[d][1]).trim(),
          id_produk: String(detailRows[d][2]).trim(),
          nama_produk: String(detailRows[d][3]).trim(),
          harga: Math.round(Number(detailRows[d][4]) || 0),
          qty: Math.round(Number(detailRows[d][5]) || 0),
          subtotal: Math.round(Number(detailRows[d][6]) || 0)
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

/**
 * Menyimpan transaksi baru secara aman:
 * - Hanya peran ikhwan atau akhwat
 * - LockService maks 10 detik di sekitar pengecekan & penulisan
 * - Idempoten berdasarkan no_pesanan
 * - Menghitung ulang seluruh harga, subtotal, total, dan kembalian di server
 * - Satu kali setValues() per sheet (Transaksi & Detail)
 */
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

  // Ambil master data terbaru untuk verifikasi harga dan status
  var master = getMasterData_();
  var lihatSemua = String(master.config.kasir_lihat_semua_tenant || 'ya').toLowerCase() === 'ya';

  var tenantMap = {};
  for (var t = 0; t < master.tenants.length; t++) {
    tenantMap[master.tenants[t].id] = master.tenants[t];
  }

  var productMap = {};
  for (var p = 0; p < master.products.length; p++) {
    productMap[master.products[p].id] = master.products[p];
  }

  // Gabungkan jika ada id_produk ganda dan validasi seluruh item di server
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
      return jsonError_('Produk dengan ID "' + pid + '" tidak ditemukan.');
    }
    if (prod.status !== 'aktif') {
      return jsonError_('Produk "' + prod.nama + '" sudah dinonaktifkan dan tidak dapat dipesan.');
    }

    var tenant = tenantMap[prod.id_tenant];
    if (!tenant || tenant.status !== 'aktif') {
      return jsonError_('Tenant untuk produk "' + prod.nama + '" tidak aktif.');
    }
    if (!lihatSemua && tenant.area !== role) {
      return jsonError_('Produk "' + prod.nama + '" bukan berasal dari area kasir Anda.');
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

  // Kunci penulisan (maks tunggu 10 detik)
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

    // Cek IDEMPOTENSI: apakah no_pesanan sudah tersimpan?
    var txLastRow = txSheet.getLastRow();
    if (txLastRow > 1) {
      var existingNumbers = txSheet.getRange(2, 1, txLastRow - 1, 1).getValues();
      for (var r = 0; r < existingNumbers.length; r++) {
        if (String(existingNumbers[r][0]).trim() === noPesanan) {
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

    // SATU kali setValues untuk Transaksi
    var txRowData = [[
      sanitizeForSheet_(noPesanan),
      waktuStr,
      role,
      totalServer,
      bayar,
      kembalianServer,
      'aktif'
    ]];
    txSheet.getRange(txLastRow + 1, 1, 1, 7).setValues(txRowData);

    // SATU kali setValues untuk seluruh baris Detail transaksi ini
    var detailRows = [];
    for (var m = 0; m < validatedItems.length; m++) {
      var vi = validatedItems[m];
      detailRows.push([
        sanitizeForSheet_(noPesanan),
        sanitizeForSheet_(vi.id_tenant),
        sanitizeForSheet_(vi.id_produk),
        sanitizeForSheet_(vi.nama_produk),
        vi.harga,
        vi.qty,
        vi.subtotal
      ]);
    }
    var detailLastRow = detailSheet.getLastRow();
    detailSheet.getRange(detailLastRow + 1, 1, detailRows.length, 7).setValues(detailRows);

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
// KELOLA TENANT & PRODUK (KASIR TERBATAS AREA SENDIRI, ADMIN PENUH)
// ============================================================================

/**
 * Menambah atau mengubah Tenant.
 * Kasir hanya boleh menambah/mengedit tenant di areanya sendiri.
 * Mengembalikan hanya record tenant yang disimpan (tanpa bootstrap penuh).
 */
function handleSaveTenant_(session, payload) {
  assertRole_(session, ['ikhwan', 'akhwat', 'admin']);

  var id = String(payload.id || '').trim();
  var nama = sanitizeText_(payload.nama, 80);
  var area = String(payload.area || '').trim().toLowerCase();
  var status = String(payload.status || 'aktif').trim().toLowerCase();

  if (!nama) {
    return jsonError_('Nama tenant wajib diisi (dan tidak boleh hanya berisi karakter simbol).');
  }
  if (session.role !== 'admin') {
    area = session.role;
  }
  if (area !== 'ikhwan' && area !== 'akhwat') {
    return jsonError_('Area tenant harus "ikhwan" atau "akhwat".');
  }
  if (status !== 'aktif' && status !== 'nonaktif') {
    return jsonError_('Status tenant harus "aktif" atau "nonaktif".');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Silakan coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(SHEET_TENANT);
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
      if (target.status === 'dihapus') {
        return jsonError_('Tenant berstatus dihapus tidak dapat diedit sebelum dipulihkan oleh Admin.');
      }
      if (session.role !== 'admin' && target.area !== session.role) {
        return jsonError_('Akses ditolak: Kasir tidak boleh mengubah tenant dari area lain.');
      }
      var finalArea = session.role === 'admin' ? area : target.area;
      sheet.getRange(target._row, 1, 1, 4).setValues([[
        target.id,
        cleanName,
        finalArea,
        status
      ]]);
      savedTenant = { id: target.id, nama: cleanName, area: finalArea, status: status };
    } else {
      var newId = generateNextId_(tenants, 'T');
      var lastRow = sheet.getLastRow();
      sheet.getRange(lastRow + 1, 1, 1, 4).setValues([[
        newId,
        cleanName,
        area,
        status
      ]]);
      savedTenant = { id: newId, nama: cleanName, area: area, status: status };
    }

    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({ tenant: savedTenant });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menambah atau mengubah Produk.
 * Kasir hanya boleh menambah/mengedit produk milik tenant di areanya sendiri.
 * Mengembalikan hanya record produk yang disimpan (tanpa bootstrap penuh).
 */
function handleSaveProduct_(session, payload) {
  assertRole_(session, ['ikhwan', 'akhwat', 'admin']);

  var id = String(payload.id || '').trim();
  var idTenant = String(payload.id_tenant || '').trim();
  var nama = sanitizeText_(payload.nama, 100);
  var harga = Number(payload.harga);
  var status = String(payload.status || 'aktif').trim().toLowerCase();

  if (!idTenant) {
    return jsonError_('Tenant produk wajib dipilih.');
  }
  if (!nama) {
    return jsonError_('Nama produk wajib diisi (dan tidak boleh hanya berisi karakter simbol).');
  }
  if (!isFinite(harga) || Math.floor(harga) !== harga || harga < 0 || harga > 100000000) {
    return jsonError_('Harga harus berupa bilangan bulat Rupiah >= 0.');
  }
  if (status !== 'aktif' && status !== 'nonaktif') {
    return jsonError_('Status produk harus "aktif" atau "nonaktif".');
  }

  // Validasi tenant memakai data master dari cache terlebih dahulu
  var cachedMaster = getMasterData_();
  var tenantMap = {};
  for (var t = 0; t < cachedMaster.tenants.length; t++) {
    tenantMap[cachedMaster.tenants[t].id] = cachedMaster.tenants[t];
  }
  var targetTenant = tenantMap[idTenant];
  if (!targetTenant) {
    return jsonError_('Tenant tidak ditemukan.');
  }
  if (targetTenant.status === 'dihapus') {
    return jsonError_('Tenant sudah dihapus dan tidak bisa ditambahkan produk baru.');
  }
  if (session.role !== 'admin' && targetTenant.area !== session.role) {
    return jsonError_('Akses ditolak: Anda hanya dapat mengelola produk tenant di area Anda.');
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    return jsonError_('Server sedang sibuk. Silakan coba lagi.');
  }

  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(SHEET_PRODUK);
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
      if (targetProd.status === 'dihapus') {
        return jsonError_('Produk berstatus dihapus tidak dapat diedit sebelum dipulihkan oleh Admin.');
      }
      var oldTenant = tenantMap[targetProd.id_tenant];
      if (session.role !== 'admin' && (!oldTenant || oldTenant.area !== session.role)) {
        return jsonError_('Akses ditolak: Anda tidak dapat mengubah produk dari area lain.');
      }
      sheet.getRange(targetProd._row, 1, 1, 5).setValues([[
        targetProd.id,
        idTenant,
        cleanName,
        harga,
        status
      ]]);
      savedProd = { id: targetProd.id, id_tenant: idTenant, nama: cleanName, harga: harga, status: status };
    } else {
      var newId = generateNextId_(products, 'P');
      var lastRow = sheet.getLastRow();
      sheet.getRange(lastRow + 1, 1, 1, 5).setValues([[
        newId,
        idTenant,
        cleanName,
        harga,
        status
      ]]);
      savedProd = { id: newId, id_tenant: idTenant, nama: cleanName, harga: harga, status: status };
    }

    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({ product: savedProd });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mengubah status aktif/nonaktif Tenant atau Produk, atau memulihkan item berstatus "dihapus" (khusus Admin).
 * Nilai "dihapus" hanya boleh dibuat melalui deleteProduct / deleteTenant.
 */
function handleToggleStatus_(session, payload) {
  assertRole_(session, ['ikhwan', 'akhwat', 'admin']);

  var type = String(payload.type || '').trim().toLowerCase();
  var id = String(payload.id || '').trim();
  var newStatus = String(payload.status || '').trim().toLowerCase();

  if (type !== 'tenant' && type !== 'produk') {
    return jsonError_('Tipe data tidak valid.');
  }
  if (!id) {
    return jsonError_('ID data wajib diisi.');
  }
  if (newStatus !== 'aktif' && newStatus !== 'nonaktif') {
    return jsonError_('Status hanya boleh diubah menjadi "aktif" atau "nonaktif".');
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

    if (type === 'tenant') {
      var tenants = readTenants_(ss);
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
      if (targetTenant.status === 'dihapus' && session.role !== 'admin') {
        return jsonError_('Akses ditolak: Hanya Admin yang dapat memulihkan tenant yang sudah dihapus.');
      }
      if (session.role !== 'admin' && targetTenant.area !== session.role) {
        return jsonError_('Akses ditolak: Kasir tidak boleh mengubah status tenant area lain.');
      }
      ss.getSheetByName(SHEET_TENANT).getRange(targetTenant._row, 4).setValue(newStatus);
    } else {
      var products = readProducts_(ss);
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
      if (targetProd.status === 'dihapus' && session.role !== 'admin') {
        return jsonError_('Akses ditolak: Hanya Admin yang dapat memulihkan produk yang sudah dihapus.');
      }
      var prodTenant = tenantMap[targetProd.id_tenant];
      if (session.role !== 'admin' && (!prodTenant || prodTenant.area !== session.role)) {
        return jsonError_('Akses ditolak: Kasir tidak boleh mengubah status produk area lain.');
      }
      ss.getSheetByName(SHEET_PRODUK).getRange(targetProd._row, 5).setValue(newStatus);
    }

    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({ type: type, id: id, status: newStatus });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mengumpulkan ID tenant dan ID produk yang pernah muncul di sheet Detail.
 */
function getDetailReferences_(ss) {
  var usedTenants = {};
  var usedProducts = {};
  var detailSheet = ss.getSheetByName(SHEET_DETAIL);
  if (detailSheet && detailSheet.getLastRow() > 1) {
    var rows = detailSheet.getRange(2, 2, detailSheet.getLastRow() - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      var tid = String(rows[i][0]).trim();
      var pid = String(rows[i][1]).trim();
      if (tid) usedTenants[tid] = true;
      if (pid) usedProducts[pid] = true;
    }
  }
  return { usedTenants: usedTenants, usedProducts: usedProducts };
}

/**
 * Menghapus produk dengan aturan integritas:
 * - Tidak pernah muncul di Detail -> hapus baris permanen.
 * - Sudah pernah muncul di Detail -> ubah status menjadi "dihapus".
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
      return jsonError_('Produk tidak ditemukan atau sudah dihapus permanen.');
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

    var refs = getDetailReferences_(ss);
    var permanentIds = [];
    var softDeletedIds = [];

    if (refs.usedProducts[id]) {
      prodSheet.getRange(targetProd._row, 5).setValue('dihapus');
      softDeletedIds.push(id);
    } else {
      prodSheet.deleteRow(targetProd._row);
      permanentIds.push(id);
    }

    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({
      permanentIds: permanentIds,
      softDeletedIds: softDeletedIds
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menghapus tenant beserta produknya atau hanya produknya saja:
 * - mode: "semua" | "produk_saja"
 * - Produk & tenant yang tidak pernah muncul di Detail dihapus permanen (dari baris bawah ke atas).
 * - Produk & tenant yang pernah muncul di Detail diubah statusnya menjadi "dihapus".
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
      return jsonError_('Tenant tidak ditemukan atau sudah dihapus permanen.');
    }
    if (session.role !== 'admin' && targetTenant.area !== session.role) {
      return jsonError_('Akses ditolak: Anda hanya dapat menghapus tenant di area Anda.');
    }

    var refs = getDetailReferences_(ss);
    var permanentIds = [];
    var softDeletedIds = [];

    // Kumpulkan produk milik tenant ini
    var prodStatusChanged = false;
    var statusColValues = [];
    for (var p = 0; p < products.length; p++) {
      statusColValues.push([products[p].status]);
    }

    var permanentProdRows = [];
    for (var k = 0; k < products.length; k++) {
      var prod = products[k];
      if (prod.id_tenant !== id) continue;

      if (refs.usedProducts[prod.id]) {
        if (prod.status !== 'dihapus') {
          statusColValues[k][0] = 'dihapus';
          prodStatusChanged = true;
        }
        softDeletedIds.push(prod.id);
      } else {
        permanentProdRows.push({ id: prod.id, row: prod._row });
      }
    }

    // Tulis pembaruan status produk dalam SATU setValues sebelum penghapusan baris permanen
    if (prodStatusChanged && statusColValues.length > 0) {
      prodSheet.getRange(2, 5, statusColValues.length, 1).setValues(statusColValues);
    }

    // Hapus baris permanen dari paling bawah ke atas agar nomor baris tidak bergeser
    permanentProdRows.sort(function (a, b) { return b.row - a.row; });
    for (var r = 0; r < permanentProdRows.length; r++) {
      prodSheet.deleteRow(permanentProdRows[r].row);
      permanentIds.push(permanentProdRows[r].id);
    }

    if (mode === 'semua') {
      if (refs.usedTenants[id]) {
        tenantSheet.getRange(targetTenant._row, 4).setValue('dihapus');
        softDeletedIds.push(id);
      } else {
        tenantSheet.deleteRow(targetTenant._row);
        permanentIds.push(id);
      }
    }

    SpreadsheetApp.flush();
    hapusCacheMaster();
    return jsonOk_({
      mode: mode,
      tenantId: id,
      permanentIds: permanentIds,
      softDeletedIds: softDeletedIds
    });
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// AKSI KHUSUS ADMIN
// ============================================================================

/**
 * Mengambil seluruh rekap, daftar transaksi, tenant, produk, dan config untuk Admin.
 */
function handleGetAdminData_(session) {
  assertRole_(session, ['admin']);
  var master = getMasterData_();
  return jsonOk_(computeAdminData_(master));
}

/**
 * Menghitung rekap akurat per kasir dan per tenant dari transaksi berstatus aktif.
 */
function computeAdminData_(master) {
  var ss = getSpreadsheet_();
  var txSheet = ss.getSheetByName(SHEET_TRANSAKSI);
  var detailSheet = ss.getSheetByName(SHEET_DETAIL);

  var tenants = master.tenants.map(function (t) {
    return { id: t.id, nama: t.nama, area: t.area, status: t.status };
  });
  var products = master.products.map(function (p) {
    return { id: p.id, id_tenant: p.id_tenant, nama: p.nama, harga: p.harga, status: p.status };
  });

  var tenantRecapMap = {};
  for (var i = 0; i < tenants.length; i++) {
    tenantRecapMap[tenants[i].id] = {
      id: tenants[i].id,
      nama: tenants[i].nama,
      area: tenants[i].area,
      status: tenants[i].status,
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
    var txRows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, 7).getValues();
    for (var r = 0; r < txRows.length; r++) {
      var noPesanan = String(txRows[r][0]).trim();
      if (!noPesanan) continue;
      var waktu = formatCellTime_(txRows[r][1]);
      var kasir = String(txRows[r][2]).trim().toLowerCase();
      var total = Math.round(Number(txRows[r][3]) || 0);
      var bayar = Math.round(Number(txRows[r][4]) || 0);
      var kembalian = Math.round(Number(txRows[r][5]) || 0);
      var status = String(txRows[r][6]).trim().toLowerCase() || 'aktif';

      var txObj = {
        no_pesanan: noPesanan,
        waktu: waktu,
        kasir: kasir,
        total: total,
        bayar: bayar,
        kembalian: kembalian,
        status: status,
        items: []
      };
      transactions.push(txObj);
      txMap[noPesanan] = txObj;

      if (status === 'aktif') {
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
    var detailRows = detailSheet.getRange(2, 1, detailSheet.getLastRow() - 1, 7).getValues();
    for (var d = 0; d < detailRows.length; d++) {
      var dNo = String(detailRows[d][0]).trim();
      if (!dNo) continue;

      var idTenant = String(detailRows[d][1]).trim();
      var idProduk = String(detailRows[d][2]).trim();
      var namaProduk = String(detailRows[d][3]).trim();
      var harga = Math.round(Number(detailRows[d][4]) || 0);
      var qty = Math.round(Number(detailRows[d][5]) || 0);
      var subtotal = Math.round(Number(detailRows[d][6]) || 0);

      if (txMap[dNo]) {
        txMap[dNo].items.push({
          id_tenant: idTenant,
          id_produk: idProduk,
          nama_produk: namaProduk,
          harga: harga,
          qty: qty,
          subtotal: subtotal
        });
      }

      // Hitung rekap tenant HANYA dari transaksi berstatus aktif
      if (activeTxSet[dNo]) {
        if (!tenantRecapMap[idTenant]) {
          tenantRecapMap[idTenant] = {
            id: idTenant,
            nama: idTenant + ' (Terhapus/Lainnya)',
            area: '-',
            status: 'nonaktif',
            jumlahPesanan: 0,
            jumlahItem: 0,
            totalUang: 0,
            _orderSet: {}
          };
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
      status: entry.status,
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

/**
 * Membatalkan transaksi (ubah status menjadi "batal", baris tidak dihapus).
 */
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

    var rows = txSheet.getRange(2, 1, txSheet.getLastRow() - 1, 7).getValues();
    var foundRow = -1;
    var currentStatus = '';
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === noPesanan) {
        foundRow = i + 2;
        currentStatus = String(rows[i][6]).trim().toLowerCase();
        break;
      }
    }

    if (foundRow === -1) {
      return jsonError_('Transaksi ' + noPesanan + ' tidak ditemukan.');
    }
    if (currentStatus === 'batal') {
      return jsonError_('Transaksi ' + noPesanan + ' sudah berstatus batal.');
    }

    txSheet.getRange(foundRow, 7).setValue('batal');
    SpreadsheetApp.flush();

    var master = getMasterData_();
    return jsonOk_(computeAdminData_(master));
  } finally {
    lock.releaseLock();
  }
}

/**
 * Menghapus seluruh baris Transaksi & Detail (khusus Admin, konfirmasi kata "RESET").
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

/**
 * Membuat ID berurutan seperti T001, T002, P001, P002.
 */
function generateNextId_(list, prefix) {
  var maxNum = 0;
  for (var i = 0; i < list.length; i++) {
    var id = String(list[i].id || '');
    if (id.indexOf(prefix) === 0) {
      var n = parseInt(id.substring(prefix.length), 10);
      if (!isNaN(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  var nextNum = maxNum + 1;
  var padded = String(nextNum);
  while (padded.length < 3) {
    padded = '0' + padded;
  }
  return prefix + padded;
}

/**
 * Membersihkan teks input: memangkas spasi, membatasi panjang,
 * dan menghapus karakter awalan berbahaya (=, +, -, @) untuk cegah formula injection.
 */
function sanitizeText_(val, maxLen) {
  if (val === null || val === undefined) return '';
  var s = String(val).replace(/[\r\n\t]+/g, ' ').trim();
  s = sanitizeForSheet_(s);
  if (maxLen && s.length > maxLen) {
    s = s.substring(0, maxLen).trim();
  }
  return s;
}

/**
 * Mencegah formula injection dengan membersihkan awalan =, +, -, @.
 */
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
