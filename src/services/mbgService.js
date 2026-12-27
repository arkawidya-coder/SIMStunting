import { ENV } from '../lib/env';
import { apiRequest } from './apiClient';
import { mockApiAdapter } from './mockApiAdapter';

export const mbgService = {
  async getMbgCandidates(params = {}) {
    if (ENV.IS_DEMO_MODE) {
      return mockApiAdapter.getMbgCandidates(params);
    }
    return apiRequest('/api/dapur-mbg/kandidat', { params });
  },
};
