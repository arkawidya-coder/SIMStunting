import { ENV } from '../lib/env';
import { apiRequest } from './apiClient';
import { mockApiAdapter } from './mockApiAdapter';
import { supabaseAdapter } from './supabaseAdapter';

export const userService = {
  async getUsers() {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.getUsers();
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.getUsers();
    return apiRequest('/api/administrasi/pengguna');
  },

  async createUser(payload) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.createUser(payload);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.createUser(payload);
    return apiRequest('/api/administrasi/pengguna', {
      method: 'POST',
      body: payload,
    });
  },

  async updateUser(userId, payload) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.updateUser(userId, payload);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.updateUser(userId, payload);
    return apiRequest(`/api/administrasi/pengguna/${userId}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async toggleUserStatus(userId) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.toggleUserStatus(userId);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.toggleUserStatus(userId);
    return apiRequest(`/api/administrasi/pengguna/${userId}/toggle-status`, {
      method: 'PATCH',
    });
  },

  async getAuditLogs() {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.getAuditLogs();
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.getAuditLogs();
    return apiRequest('/api/administrasi/audit-logs');
  },
};
