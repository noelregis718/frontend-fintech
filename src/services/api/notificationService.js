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

  /**
   * Mark a single notification as read
   * @param {string} id - Notification ID
   * @returns {Promise<Object>} API response
   */
  static async markAsRead(id) {
    try {
      console.log('🚀 NotificationService.markAsRead - Calling real backend:', id);
      const response = await apiClient.put(`/notifications/${id}/read`);
      console.log('✅ NotificationService.markAsRead - Response:', response.data);
      return response;
    } catch (error) {
      console.error('❌ NotificationService.markAsRead - Error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Dismiss a notification
   * @param {string} id - Notification ID
   * @returns {Promise<Object>} API response
   */
  static async dismissNotification(id) {
    try {
      console.log('🚀 NotificationService.dismissNotification - Calling real backend:', id);
      const response = await apiClient.put(`/notifications/${id}/dismiss`);
      console.log('✅ NotificationService.dismissNotification - Response:', response.data);
      return response;
    } catch (error) {
      console.error('❌ NotificationService.dismissNotification - Error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Mark all notifications as read
   * @returns {Promise<Object>} API response
   */
  static async markAllAsRead() {
    try {
      console.log('🚀 NotificationService.markAllAsRead - Calling real backend');
      const response = await apiClient.put('/notifications/read-all');
      console.log('✅ NotificationService.markAllAsRead - Response:', response.data);
      return response;
    } catch (error) {
      console.error('❌ NotificationService.markAllAsRead - Error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get unread notification count
   * @returns {Promise<Object>} API response with count
   */
  static async getUnreadCount() {
    try {
      console.log('🚀 NotificationService.getUnreadCount - Calling real backend');
      const response = await apiClient.get('/notifications/unread-count');
      console.log('✅ NotificationService.getUnreadCount - Response:', response.data);
      return response;
    } catch (error) {
      console.error('❌ NotificationService.getUnreadCount - Error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Perform an action on a notification
   * @param {string} id - Notification ID
   * @param {string} action - Action to perform (e.g. 'confirmed_income', 'confirmed_transfer')
   * @returns {Promise<Object>} API response
   */
  static async performAction(id, action) {
    try {
      console.log('🚀 NotificationService.performAction - Calling real backend:', id, action);
      const response = await apiClient.post(`/notifications/${id}/action`, { action });
      console.log('✅ NotificationService.performAction - Response:', response.data);
      return response;
    } catch (error) {
      console.error('❌ NotificationService.performAction - Error:', error.response?.data || error.message);
      throw error;
    }
  }
}

export default NotificationService;
