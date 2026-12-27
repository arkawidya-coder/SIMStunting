/**
 * Konfigurasi environment publik untuk frontend WebGIS.
 * Hanya menyimpan variabel publik VITE_* yang aman dikirim ke browser.
 */
const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();
const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawSupabaseKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

const isSupabaseMode = Boolean(rawSupabaseUrl && rawSupabaseKey);

export const ENV = {
  API_BASE_URL: rawBaseUrl.replace(/\/+$/, ''),
  SUPABASE_URL: rawSupabaseUrl.replace(/\/+$/, ''),
  SUPABASE_PUBLISHABLE_KEY: rawSupabaseKey,
  IS_SUPABASE_MODE: isSupabaseMode,
  IS_DEMO_MODE: !isSupabaseMode && rawBaseUrl.length === 0,
};
