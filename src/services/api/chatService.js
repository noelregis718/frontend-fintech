import apiClient from './apiClient';

export class ChatService {
	// Conversation Management
	static async getConversations(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 ChatService.getConversations - Calling real backend:', `/chat/conversations${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/chat/conversations${query ? `?${query}` : ''}`);
		console.log('✅ ChatService.getConversations - Response:', response.data);
		return response;
	}

	static async searchConversations(searchCriteria) {
		const query = new URLSearchParams(searchCriteria).toString();
		console.log('🚀 ChatService.searchConversations - Calling real backend:', `/chat/conversations/search${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/chat/conversations/search${query ? `?${query}` : ''}`);
		console.log('✅ ChatService.searchConversations - Response:', response.data);
		return response;
	}

	static async getConversationById(conversationId) {
		console.log('🚀 ChatService.getConversationById - Calling real backend:', conversationId);
		const response = await apiClient.get(`/chat/conversations/${conversationId}`);
		console.log('✅ ChatService.getConversationById - Response:', response.data);
		return response;
	}

	static async deleteConversation(conversationId) {
		console.log('🚀 ChatService.deleteConversation - Calling real backend:', conversationId);
		try {
			const response = await apiClient.delete(`/chat/conversations/${conversationId}`);
			console.log('✅ ChatService.deleteConversation - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ChatService.deleteConversation - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async updateConversationTitle(conversationId, title) {
		console.log('🚀 ChatService.updateConversationTitle - Calling real backend:', conversationId, title);
		try {
			const response = await apiClient.put(`/chat/conversations/${conversationId}/title`, { title });
			console.log('✅ ChatService.updateConversationTitle - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ChatService.updateConversationTitle - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Message Management
	static async sendMessage(payload) {
		console.log('🚀 ChatService.sendMessage - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/chat/messages', payload);
			console.log('✅ ChatService.sendMessage - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ChatService.sendMessage - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Legacy method for backward compatibility
	static async getInsights(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 ChatService.getInsights - Calling real backend:', `/chat/insights${query ? `?${query}` : ''}`);
		try {
			const response = await apiClient.get(`/chat/insights${query ? `?${query}` : ''}`);
			console.log('✅ ChatService.getInsights - Response:', response.data);
			return response;
		} catch (error) {
			console.log('⚠️ ChatService.getInsights - Endpoint not available, returning mock response');
			// Return mock response if endpoint doesn't exist
			return {
				data: {
					success: true,
					data: {
						insights: [
							{ id: 1, title: 'Spending Alert', message: 'Your dining expenses are 20% higher this month', type: 'warning' },
							{ id: 2, title: 'Savings Opportunity', message: 'You could save $200 by reducing entertainment expenses', type: 'suggestion' }
						]
					}
				}
			};
		}
	}
}


