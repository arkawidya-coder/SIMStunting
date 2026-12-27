import { ENV } from '../lib/env';
import { apiRequest, fetchSanctumCsrfCookie } from './apiClient';
import { mockApiAdapter } from './mockApiAdapter';
import { supabaseAdapter } from './supabaseAdapter';

export const authService = {
  async login({ email, password }) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.login({ email, password });
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.login({ email, password });
    await fetchSanctumCsrfCookie();
    return apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      skipUnauthorizedCallback: true,
    });
  },

  async loginWithGoogle() {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.loginWithGoogle();
    throw new Error('Login Google hanya tersedia pada mode Supabase.');
  },

  async logout() {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.logout();
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.logout();
    return apiRequest('/api/auth/logout', { method: 'POST' });
  },

  async getCurrentUser() {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.getCurrentUser();
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.getCurrentUser();
    return apiRequest('/api/auth/me', { skipUnauthorizedCallback: true });
  },

  async switchPreviewRole(roleName) {
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.switchPreviewRole(roleName);
    return null;
  },
};
