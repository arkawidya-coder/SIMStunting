import { ENV } from '../lib/env';
import { apiRequest } from './apiClient';
import { mockApiAdapter } from './mockApiAdapter';
import { supabaseAdapter } from './supabaseAdapter';

export const dashboardService = {
  async getFilterOptions() {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.getFilterOptions();
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.getFilterOptions();
    return apiRequest('/api/referensi/filter');
  },

  async getDashboardSummary(params = {}) {
    if (ENV.IS_SUPABASE_MODE) return supabaseAdapter.getDashboardSummary(params);
    if (ENV.IS_DEMO_MODE) return mockApiAdapter.getDashboardSummary(params);
    return apiRequest('/api/dashboard/ringkasan', { params });
  },
};
