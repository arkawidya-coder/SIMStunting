import { ENV } from '../lib/env';
import { apiRequest } from './apiClient';
import { mockApiAdapter } from './mockApiAdapter';

export const rekapService = {
  async getRekapitulasiWilayah(params = {}) {
    if (ENV.IS_DEMO_MODE) {
      return mockApiAdapter.getRekapitulasiWilayah(params);
    }
    return apiRequest('/api/rekapitulasi/wilayah', { params });
  },
};
