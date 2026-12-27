import { ENV } from '../lib/env';
import { apiRequest } from './apiClient';
import { mockApiAdapter } from './mockApiAdapter';

export const dashboardService = {
  async getFilterOptions() {
    if (ENV.IS_DEMO_MODE) {
      return mockApiAdapter.getFilterOptions();
    }
    return apiRequest('/api/referensi/filter');
  },

  async getDashboardSummary(params = {}) {
    if (ENV.IS_DEMO_MODE) {
      return mockApiAdapter.getDashboardSummary(params);
    }
    return apiRequest('/api/dashboard/ringkasan', { params });
  },
};
