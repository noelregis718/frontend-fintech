import apiClient from './apiClient';

export class AnalyticsService {
  static async spending(params = {}) {
    const query = new URLSearchParams(params).toString();
    return apiClient.get(`/analytics/spending${query ? `?${query}` : ''}`);
  }
}


