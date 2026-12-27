import { ENV } from '../lib/env';
import { apiRequest } from './apiClient';
import { mockApiAdapter } from './mockApiAdapter';
import { supabaseAdapter } from './supabaseAdapter';

export const konflikService = {
  async getConflicts(params = {}) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.getConflicts(params);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.getConflicts(params);
    return apiRequest('/api/konflik-pengukuran', { params });
  },

  async resolveConflict(conflictId, payload) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.resolveConflict(conflictId, payload);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.resolveConflict(conflictId, payload);
    return apiRequest(`/api/konflik-pengukuran/${conflictId}/selesaikan`, {
      method: 'POST',
      body: payload,
    });
  },
};
