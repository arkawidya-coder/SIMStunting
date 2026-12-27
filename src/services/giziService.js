import { ENV } from '../lib/env';
import { apiRequest } from './apiClient';
import { mockApiAdapter } from './mockApiAdapter';

export const giziService = {
  async getMonitoringGizi(params = {}) {
    if (ENV.IS_DEMO_MODE) {
      return mockApiAdapter.getMonitoringGizi(params);
    }
    return apiRequest('/api/monitoring/status-gizi', { params });
  },
};
