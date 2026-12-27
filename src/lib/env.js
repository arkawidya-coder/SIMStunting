/**
 * Konfigurasi environment publik untuk frontend WebGIS.
 * Hanya menyimpan variabel publik VITE_* yang aman dikirim ke browser.
 */
const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();

export const ENV = {
  API_BASE_URL: rawBaseUrl.replace(/\/+$/, ''),
  IS_DEMO_MODE: rawBaseUrl.length === 0,
};
