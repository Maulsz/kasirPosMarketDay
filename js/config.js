/**
 * KONFIGURASI BACKEND FRONTEND
 *
 * Cara mendapatkan link Web App Apps Script:
 * 1. Buka editor Apps Script yang berisi Code.gs.
 * 2. Klik menu: Deploy > Manage deployments (atau New deployment jika belum pernah deploy).
 * 3. Pastikan Execute as = "Me" dan Who has access = "Anyone".
 * 4. Salin "Web app URL" yang berakhiran /exec, lalu tempel di bawah ini.
 *
 * PENTING: Setiap kali Anda mengubah file Code.gs (misalnya mengubah NAMA_EVENT
 * atau SPREADSHEET_ID), wajib lakukan:
 * Deploy > Manage deployments > ikon pensil (Edit) > Version: New version > Deploy.
 * URL Web App tetap sama, jadi file config.js ini tidak perlu diubah lagi.
 */
const API_URL = "https://script.google.com/macros/s/AKfycbzsNu0ewFCikbzwULND7o3ezA_oU93UL8XKQghuVpF3opHJSJnFP2PYqcM4JUZjRbrAIA/exec";

/**
 * Apakah foto bukti wajib diambil sebelum kasir bisa menekan Bayar untuk QRIS?
 * true  = wajib ambil foto bukti dulu sebelum Bayar aktif.
 * false = kasir boleh menyelesaikan transaksi QRIS tanpa foto bukti.
 */
const BUKTI_QRIS_WAJIB = true;

/**
 * Path gambar kode QRIS per pos kasir.
 * - Nilai default memakai "img/qris-contoh.svg" (QR contoh).
 * - Cara mengganti dengan QRIS asli: taruh file gambar QRIS ke folder img/
 *   (misalnya "img/qris-ikhwan.png" dan "img/qris-akhwat.png"), lalu isi path-nya di bawah ini.
 * - Jika diisi string kosong (""), tombol "Tampilkan QRIS" tidak akan ditampilkan.
 */
const QRIS_IMAGE = {
  ikhwan: "img/qris-contoh.svg",
  akhwat: "img/qris-contoh.svg"
};
