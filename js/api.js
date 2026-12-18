/**
 * Pembungkus komunikasi fetch ke Google Apps Script Web App.
 * Menggunakan Content-Type text/plain;charset=utf-8 agar tidak memicu preflight CORS.
 */

const API_TIMEOUT_MS = 20000; // Batas waktu tunggu 20 detik
let authTokenProvider = () => "";

/**
 * Mendaftarkan fungsi pengambil token aktif (dari sessionStorage untuk kasir atau memori untuk admin).
 */
function setAuthTokenProvider(fn) {
  authTokenProvider = typeof fn === "function" ? fn : () => "";
}

/**
 * Memeriksa apakah API_URL di js/config.js sudah diisi.
 */
function isApiConfigured() {
  return (
    typeof API_URL === "string" &&
    API_URL.trim() !== "" &&
    API_URL !== "TEMPEL_LINK_DEPLOY_APPS_SCRIPT_DI_SINI" &&
    /^https?:\/\//i.test(API_URL.trim())
  );
}

/**
 * Mengirim ping diam-diam via GET ?action=ping untuk membangunkan Apps Script (mengurangi cold start).
 */
async function pingServer() {
  if (!isApiConfigured()) {
    return { ok: false, unconfigured: true };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const sep = API_URL.includes("?") ? "&" : "?";
    const res = await fetch(`${API_URL.trim()}${sep}action=ping`, {
      method: "GET",
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return { ok: false };
    const json = await res.json();
    return json;
  } catch (err) {
    clearTimeout(timer);
    return { ok: false };
  }
}

/**
 * Memanggil endpoint tunggal doPost(e) pada Apps Script.
 * @param {string} action - Nama aksi backend
 * @param {object} payload - Data yang dikirim
 * @returns {Promise<any>} Data dari respons `{ ok: true, data }`
 */
async function api(action, payload = {}) {
  if (!isApiConfigured()) {
    throw new Error(
      "Link Google Apps Script belum diisi di file js/config.js (konstanta API_URL)."
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  const body = {
    action: action,
    payload: payload || {}
  };

  if (action !== "ping" && action !== "login") {
    const token = authTokenProvider();
    if (!token) {
      clearTimeout(timeoutId);
      throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
    }
    body.token = token;
  }

  try {
    const response = await fetch(API_URL.trim(), {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Server merespons dengan status HTTP ${response.status}.`);
    }

    const rawText = await response.text();
    let result;
    try {
      result = JSON.parse(rawText);
    } catch (parseErr) {
      throw new Error(
        "Respons server tidak valid (bukan JSON). Pastikan Web App di-deploy dengan akses 'Anyone'."
      );
    }

    if (!result || result.ok !== true) {
      const msg = (result && result.error) || "Permintaan ditolak oleh server.";
      const err = new Error(msg);
      if (msg.toLowerCase().includes("sesi login tidak valid") || msg.toLowerCase().includes("kedaluwarsa")) {
        err.isAuthError = true;
      }
      throw err;
    }

    return result.data;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      throw new Error("Koneksi timeout (melebihi 20 detik). Periksa sinyal internet Anda.");
    }
    if (err instanceof TypeError) {
      throw new Error(
        "Gagal menghubungi server. Periksa koneksi internet atau konfigurasi deploy Apps Script."
      );
    }
    throw err;
  }
}

/**
 * Mengambil pembaruan master data (tenant & produk) berdasarkan versi terakhir di klien.
 * Jika tidak ada perubahan di server, backend mengembalikan `{ changed: false, version }`.
 */
async function fetchMasterData(version) {
  const payload = {};
  if (version !== undefined && version !== null && version !== "") {
    payload.version = version;
  }
  return api("getMaster", payload);
}
