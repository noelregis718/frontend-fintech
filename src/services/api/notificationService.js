import apiClient from './apiClient';

export class NotificationService {
  /**
   * List notifications with optional filters
   * @param {Object} params - Query parameters
   * @param {string} params.status - Filter by notification status
   * @param {string} params.type - Filter by notification type
   * @param {number} params.limit - Limit for pagination
   * @param {number} params.offset - Offset for pagination
   * @returns {Promise<Object>} API response
   */
  static async getNotifications(params = {}) {
    try {
      console.log('🚀 NotificationService.getNotifications - Calling real backend:', params);
      const response = await apiClient.get('/notifications', { params });
      console.log('✅ NotificationService.getNotifications - Response:', response.data);
      return response;
    } catch (error) {
      console.error('❌ NotificationService.getNotifications - Error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Update notification status
   * @param {string} id - Notification ID
   * @param {string} status - New status ('read', 'unread', 'dismissed')
   * @returns {Promise<Object>} API response
   */
  static async updateStatus(id, status) {
    try {
      console.log('🚀 NotificationService.updateStatus - Calling real backend:', id, status);
      const response = await apiClient.patch(`/notifications/${id}/status`, { status });
      console.log('✅ NotificationService.updateStatus - Response:', response.data);
      return response;
    } catch (error) {
      console.error('❌ NotificationService.updateStatus - Error:', error.response?.data || error.message);
      throw error;
    }
  }
}

export default NotificationService;
