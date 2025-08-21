import apiClient from './apiClient';

export class ChatService {
	static async listConversations(params = {}) {
		const query = new URLSearchParams(params).toString();
		return apiClient.get(`/chat/conversations${query ? `?${query}` : ''}`);
	}

	static async sendMessage(payload) {
		return apiClient.post('/chat/messages', payload);
	}

	static async getInsights(params = {}) {
		const query = new URLSearchParams(params).toString();
		return apiClient.get(`/chat/insights${query ? `?${query}` : ''}`);
	}
}


