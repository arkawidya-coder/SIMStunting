import { ENV } from '../lib/env';
import { apiRequest } from './apiClient';
import { mockApiAdapter } from './mockApiAdapter';
import { supabaseAdapter } from './supabaseAdapter';

export const balitaService = {
  async getBalitaList(params = {}) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.getBalitaList(params);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.getBalitaList(params);
    return apiRequest('/api/balita', { params });
  },

  async verifyBalitaMeasurement(balitaId) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.verifyBalitaMeasurement(balitaId);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.verifyBalitaMeasurement(balitaId);
    return apiRequest(`/api/balita/${balitaId}/verifikasi`, { method: 'POST' });
  },

  async recordBalitaMeasurement(balitaId, payload) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.recordBalitaMeasurement(balitaId, payload);
    throw new Error('Pencatatan pengukuran balita hanya tersedia pada mode Supabase.');
  },

  async createBalitaWithMeasurement(payload) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.createBalitaWithMeasurement(payload);
    throw new Error('Input balita baru hanya tersedia pada mode Supabase.');
  },

  async resolveDuplicateCandidate(duplicateId, actionLabel) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.resolveDuplicateCandidate(duplicateId, actionLabel);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.resolveDuplicateCandidate(duplicateId, actionLabel);
    return apiRequest(`/api/balita/duplikasi/${duplicateId}/putusan`, {
      method: 'POST',
      body: { keputusan: actionLabel },
    });
  },
};
