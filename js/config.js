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
 * atau KASIR_LIHAT_SEMUA_TENANT), wajib lakukan:
 * Deploy > Manage deployments > ikon pensil (Edit) > Version: New version > Deploy.
 * URL Web App tetap sama, jadi file config.js ini tidak perlu diubah lagi.
 */
const API_URL = "https://script.google.com/macros/s/AKfycbwLO_Mm9KemdUhdl8bSfngV_NJ0jo85LcS8kBvFENbMPBKRlwV7QsB2uGzQpEZafDEI/exec";
