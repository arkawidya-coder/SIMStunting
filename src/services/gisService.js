import { ENV } from '../lib/env';
import { apiRequest } from './apiClient';
import { mockApiAdapter } from './mockApiAdapter';
import { supabaseAdapter } from './supabaseAdapter';

export const gisService = {
  async getStuntingMapData(params = {}) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.getStuntingMapData(params);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.getStuntingMapData(params);
    return apiRequest('/api/gis/persebaran-stunting', { params });
  },

  async getZoneAnalysis(params = {}) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.getZoneAnalysis(params);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.getZoneAnalysis(params);
    return apiRequest('/api/gis/zona-prioritas', { params });
  },

  async rerunZoneAnalysis(radiusMeters) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.rerunZoneAnalysis(radiusMeters);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.rerunZoneAnalysis(radiusMeters);
    return apiRequest('/api/gis/zona-prioritas/jalankan-ulang', {
      method: 'POST',
      body: { radius_meters: Number(radiusMeters) },
    });
  },

  async updateRadiusSetting(radiusMeters) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.updateRadiusSetting(radiusMeters);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.updateRadiusSetting(radiusMeters);
    return apiRequest('/api/administrasi/radius-zona', {
      method: 'PUT',
      body: { radius_meters: Number(radiusMeters) },
    });
  },

  async getMasterWilayah() {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.getMasterWilayah();
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.getMasterWilayah();
    return apiRequest('/api/administrasi/wilayah');
  },

  async createWilayah(payload) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.createWilayah(payload);
    throw new Error('Entri wilayah baru hanya tersedia pada mode Supabase.');
  },

  async createPosyandu(payload) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.createPosyandu(payload);
    throw new Error('Entri posyandu baru hanya tersedia pada mode Supabase.');
  },
};
