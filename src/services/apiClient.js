import { ENV } from '../lib/env';

let unauthorizedHandler = null;

export class ApiError extends Error {
  constructor(message, status = 500, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

function getCookieValue(name) {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function getSafeStatusMessage(status, fallback) {
  if (status === 401) {
    return 'Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan.';
  }
  if (status === 403) {
    return 'Anda tidak memiliki hak akses untuk melihat atau mengubah sumber daya ini.';
  }
  if (status === 404) {
    return 'Data yang diminta tidak ditemukan pada server.';
  }
  if (status === 422) {
    return fallback || 'Data masukan tidak valid. Periksa kembali isian formulir Anda.';
  }
  if (status >= 500) {
    return 'Terjadi gangguan sementara pada layanan server. Silakan coba beberapa saat lagi.';
  }
  return fallback || 'Permintaan gagal diproses. Silakan coba kembali.';
}

/**
 * Klien HTTP utama untuk integrasi Laravel REST API + Laravel Sanctum (cookie stateful).
 * Tidak menyimpan token autentikasi di localStorage.
 */
export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, params, headers = {}, skipUnauthorizedCallback = false } = options;

  let url = `${ENV.API_BASE_URL}${endpoint}`;
  if (params && typeof params === 'object') {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'semua') {
        search.append(key, String(value));
      }
    });
    const qs = search.toString();
    if (qs) {
      url += `${url.includes('?') ? '&' : '?'}${qs}`;
    }
  }

  const requestHeaders = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const xsrfToken = getCookieValue('XSRF-TOKEN');
  if (xsrfToken && method !== 'GET') {
    requestHeaders['X-XSRF-TOKEN'] = xsrfToken;
  }

  try {
    const response = await fetch(url, {
      method,
      credentials: 'include',
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (response.status === 204) {
      return null;
    }

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await response.json() : null;

    if (!response.ok) {
      if (response.status === 401 && !skipUnauthorizedCallback && unauthorizedHandler) {
        unauthorizedHandler();
      }
      const serverMsg = payload && typeof payload.message === 'string' ? payload.message : null;
      throw new ApiError(
        getSafeStatusMessage(response.status, serverMsg),
        response.status,
        payload?.code || `HTTP_${response.status}`
      );
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      'Tidak dapat terhubung ke server API. Periksa koneksi jaringan Anda.',
      0,
      'NETWORK_ERROR'
    );
  }
}

export async function fetchSanctumCsrfCookie() {
  if (ENV.IS_DEMO_MODE) return true;
  try {
    await fetch(`${ENV.API_BASE_URL}/sanctum/csrf-cookie`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    return true;
  } catch {
    throw new ApiError(
      'Gagal menginisialisasi sesi keamanan CSRF. Periksa koneksi jaringan Anda.',
      0,
      'CSRF_ERROR'
    );
  }
}
