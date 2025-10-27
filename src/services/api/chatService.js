import apiClient from './apiClient';

export class ChatService {
	/**
	 * Normalize API response to consistent format
	 * @param {Object} response - Raw API response
	 * @param {string} successMessage - Success message to return
	 * @returns {Object} Normalized response { success, data, message }
	 */
	static normalizeResponse(response, successMessage = 'Operation successful') {
		// Handle axios response wrapper
		const rawData = response?.data || response;
		
		// If already in normalized format, return as-is
		if (rawData && typeof rawData === 'object' && 'success' in rawData && 'data' in rawData) {
			return rawData;
		}
		
		// Normalize to consistent format
		return {
			success: true,
			data: rawData?.data || rawData,
			message: rawData?.message || successMessage
		};
	}

	/**
	 * Normalize API error to consistent format
	 * @param {Error} error - Error object
	 * @param {string} defaultMessage - Default error message
	 * @returns {Object} Normalized error { success: false, data: null, message }
	 */
	static normalizeError(error, defaultMessage = 'Operation failed') {
		return {
			success: false,
			data: null,
			message: error?.response?.data?.message || error?.response?.data?.error || error?.message || defaultMessage
		};
	}

	// Only use the two documented endpoints:
	// 1. GET /api/chat/conversations - List conversations
	// 2. POST /api/chat/messages - Send chat message

	// Get conversations using documented endpoint
	static async getConversations(params = {}) {
		console.log('🚀 ChatService.getConversations - Using documented endpoint with proper parameters');
		
		// Build proper parameters based on the ChatMessage schema
		const queryParams = {
			// Common conversation parameters
			...(params.limit && { limit: params.limit }),
			...(params.offset && { offset: params.offset }),
			...(params.userId && { userId: params.userId }),
			...(params.conversationId && { conversationId: params.conversationId }),
			...(params.messageType && { messageType: params.messageType }),
			...(params.sender && { sender: params.sender }),
			...(params.isActive !== undefined && { isActive: params.isActive }),
			
			// Date range parameters
			...(params.startDate && { startDate: params.startDate }),
			...(params.endDate && { endDate: params.endDate }),
			
			// Response format
			format: 'json'
		};

		// Build query string
		const query = new URLSearchParams(queryParams).toString();
		const endpoint = `/chat/conversations?${query}`;
		
		console.log('🔍 Calling documented endpoint:', endpoint);
		console.log('🔍 Parameters:', queryParams);

		try {
			// Single API call to the documented endpoint
			const response = await apiClient.get(endpoint);
			console.log('✅ ChatService.getConversations - Success:', response.data);
			
			// Handle the new response format from backend
			if (response.data.success && response.data.data) {
				// New format: { success: true, data: [...] }
				const conversations = response.data.data || [];
				
				// Transform each conversation to include messages if available
				const transformedConversations = conversations.map(conv => ({
					id: conv.id,
					title: conv.title,
					messageCount: conv.messageCount,
					lastMessage: conv.lastMessage,
					createdAt: conv.createdAt,
					updatedAt: conv.updatedAt,
					messages: conv.messages || []
				}));
				
				return this.normalizeResponse({
					data: {
						conversations: transformedConversations,
						total: conversations.length,
						success: true
					}
				}, 'Conversations fetched successfully');
			} else {
				// Fallback for old format
				const transformedData = {
					conversations: response.data.conversations || response.data || [],
					messages: response.data.messages || [],
					total: response.data.total || 0,
					limit: response.data.limit || 50,
					offset: response.data.offset || 0
				};
				
				return this.normalizeResponse({ data: transformedData }, 'Conversations fetched successfully');
			}
		} catch (error) {
			console.error('❌ ChatService.getConversations - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			return this.normalizeError(error, 'Failed to fetch conversations');
		}
	}

	// Alias for backward compatibility
	static async listConversations(params = {}) {
		return this.getConversations(params);
	}

	// Send message using documented endpoint
	static async sendMessage(payload) {
		console.log('🚀 ChatService.sendMessage - Using documented endpoint with proper parameters');
		
		// Build proper payload based on the ChatMessage schema
		const messagePayload = {
			// Required fields from ChatMessage schema
			message: payload.message || payload.text || payload.content || '',
			sender: payload.sender || 'user',
			messageType: payload.messageType || 'text',
			
			// Optional fields from ChatMessage schema
			...(payload.userId && { userId: payload.userId }),
			...(payload.conversationId && { conversationId: payload.conversationId }),
			...(payload.metadata && { metadata: payload.metadata }),
			...(payload.aiModel && { aiModel: payload.aiModel }),
			...(payload.processingTime && { processingTime: payload.processingTime }),
			...(payload.feedbackRating && { feedbackRating: payload.feedbackRating }),
			...(payload.isSensitive !== undefined && { isSensitive: payload.isSensitive }),
			...(payload.parentMessageId && { parentMessageId: payload.parentMessageId }),
			
			// Timestamps
			createdAt: new Date().toISOString()
		};

		console.log('🔍 Calling documented endpoint: POST /chat/messages');
		console.log('🔍 Payload:', messagePayload);

		try {
			// Single API call to the documented endpoint
			const response = await apiClient.post('/chat/messages', messagePayload);
			console.log('✅ ChatService.sendMessage - Success:', response.data);
			
			// Transform response to match expected frontend format
			const transformedData = {
				// Map backend response to frontend format
				id: response.data.data?.id || response.data.id || '',
				userId: response.data.data?.userId || response.data.userId || '',
				conversationId: response.data.data?.conversationId || response.data.conversationId || '',
				message: response.data.data?.message || response.data.message || response.data.response || response.data.content || '',
				sender: response.data.data?.sender || response.data.sender || 'ai',
				messageType: response.data.data?.messageType || response.data.messageType || 'text',
				metadata: response.data.data?.metadata || response.data.metadata || null,
				aiModel: response.data.data?.aiModel || response.data.aiModel || null,
				processingTime: response.data.data?.processingTime || response.data.processingTime || null,
				feedbackRating: response.data.data?.feedbackRating || response.data.feedbackRating || null,
				isSensitive: response.data.data?.isSensitive || response.data.isSensitive || false,
				parentMessageId: response.data.data?.parentMessageId || response.data.parentMessageId || null,
				createdAt: response.data.data?.createdAt || response.data.createdAt || new Date().toISOString()
			};
			
			return this.normalizeResponse({ data: transformedData }, 'Message sent successfully');
		} catch (error) {
			console.error('❌ ChatService.sendMessage - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			return this.normalizeError(error, 'Failed to send message');
		}
	}

	// Search conversations using documented endpoint
	static async searchConversations(searchParams = {}) {
		console.log('🚀 ChatService.searchConversations - Using documented endpoint with proper parameters');
		
		// Build proper parameters for search
		const queryParams = {
			// Search parameters
			...(searchParams.query && { query: searchParams.query }),
			...(searchParams.userId && { userId: searchParams.userId }),
			...(searchParams.limit && { limit: searchParams.limit }),
			...(searchParams.offset && { offset: searchParams.offset }),
			...(searchParams.startDate && { startDate: searchParams.startDate }),
			...(searchParams.endDate && { endDate: searchParams.endDate }),
			
			// Response format
			format: 'json'
		};

		// Build query string
		const query = new URLSearchParams(queryParams).toString();
		const endpoint = `/chat/conversations/search?${query}`;
		
		console.log('🔍 Calling documented endpoint:', endpoint);
		console.log('🔍 Parameters:', queryParams);

		try {
			const response = await apiClient.get(endpoint);
			console.log('✅ ChatService.searchConversations - Success:', response.data);
			
			return { data: response.data };
		} catch (error) {
			console.error('❌ ChatService.searchConversations - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			return { data: { conversations: [], total: 0 } };
		}
	}

	// Get specific conversation with messages using documented endpoint
	static async getConversation(conversationId, params = {}) {
		console.log('🚀 ChatService.getConversation - Using documented endpoint:', conversationId);
		
		// Build query parameters
		const queryParams = {
			...(params.limit && { limit: params.limit }),
			...(params.offset && { offset: params.offset }),
			...(params.includeMetadata && { includeMetadata: params.includeMetadata }),
			
			format: 'json'
		};

		const query = new URLSearchParams(queryParams).toString();
		const endpoint = `/chat/conversations/${conversationId}${query ? `?${query}` : ''}`;
		
		console.log('🔍 Calling documented endpoint:', endpoint);

		try {
			const response = await apiClient.get(endpoint);
			console.log('✅ ChatService.getConversation - Success:', response.data);
			
			return { data: response.data };
		} catch (error) {
			console.error('❌ ChatService.getConversation - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			return { data: { conversation: null, messages: [] } };
		}
	}

	// Delete conversation using documented endpoint
	static async deleteConversation(conversationId) {
		console.log('🚀 ChatService.deleteConversation - Using documented endpoint:', conversationId);
		
		try {
			const response = await apiClient.delete(`/chat/conversations/${conversationId}`);
			console.log('✅ ChatService.deleteConversation - Success:', response.data);
			
			return { data: response.data };
		} catch (error) {
			console.error('❌ ChatService.deleteConversation - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			throw error;
		}
	}

	// Update conversation title using documented endpoint
	static async updateConversationTitle(conversationId, title) {
		console.log('🚀 ChatService.updateConversationTitle - Using documented endpoint:', conversationId, title);
		
		const payload = {
			title: title,
			updatedAt: new Date().toISOString()
		};

		try {
			const response = await apiClient.put(`/chat/conversations/${conversationId}/title`, payload);
			console.log('✅ ChatService.updateConversationTitle - Success:', response.data);
			
			return { data: response.data };
		} catch (error) {
			console.error('❌ ChatService.updateConversationTitle - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			throw error;
		}
	}

	// Search conversations
	static async searchConversations(searchParams = {}) {
		console.log('🚀 ChatService.searchConversations - Using documented endpoint with search parameters');
		
		// Build proper parameters for conversation search
		const queryParams = {
			...(searchParams.query && { query: searchParams.query }),
			...(searchParams.limit && { limit: searchParams.limit }),
			...(searchParams.offset && { offset: searchParams.offset }),
			...(searchParams.userId && { userId: searchParams.userId }),
			...(searchParams.startDate && { startDate: searchParams.startDate }),
			...(searchParams.endDate && { endDate: searchParams.endDate }),
			...(searchParams.messageType && { messageType: searchParams.messageType }),
			format: 'json'
		};

		// Build query string
		const query = new URLSearchParams(queryParams).toString();
		const endpoint = `/chat/conversations/search?${query}`;
		
		console.log('🔍 Calling documented endpoint:', endpoint);
		console.log('🔍 Parameters:', queryParams);

		try {
			const response = await apiClient.get(endpoint);
			console.log('✅ ChatService.searchConversations - Success:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ChatService.searchConversations - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			throw error;
		}
	}

	// Get conversation with messages by ID
	static async getConversationById(conversationId, params = {}) {
		console.log('🚀 ChatService.getConversationById - Using documented endpoint:', conversationId);
		
		// Build query parameters for conversation details
		const queryParams = {
			...(params.includeMessages !== undefined && { includeMessages: params.includeMessages }),
			...(params.messageLimit && { messageLimit: params.messageLimit }),
			...(params.messageOffset && { messageOffset: params.messageOffset }),
			format: 'json'
		};

		// Build query string
		const query = new URLSearchParams(queryParams).toString();
		const endpoint = `/chat/conversations/${conversationId}${query ? `?${query}` : ''}`;
		
		console.log('🔍 Calling documented endpoint:', endpoint);
		console.log('🔍 Parameters:', queryParams);

		try {
			const response = await apiClient.get(endpoint);
			console.log('✅ ChatService.getConversationById - Success:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ChatService.getConversationById - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			throw error;
		}
	}

	// Delete conversation
	static async deleteConversation(conversationId) {
		console.log('🚀 ChatService.deleteConversation - Using documented endpoint:', conversationId);
		
		const endpoint = `/chat/conversations/${conversationId}`;
		console.log('🔍 Calling documented endpoint:', endpoint);

		try {
			const response = await apiClient.delete(endpoint);
			console.log('✅ ChatService.deleteConversation - Success:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ChatService.deleteConversation - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			throw error;
		}
	}

	// Update conversation title
	static async updateConversationTitle(conversationId, title) {
		console.log('🚀 ChatService.updateConversationTitle - Using documented endpoint:', conversationId, title);
		
		const endpoint = `/chat/conversations/${conversationId}/title`;
		console.log('🔍 Calling documented endpoint:', endpoint);

		try {
			const response = await apiClient.put(endpoint, { title });
			console.log('✅ ChatService.updateConversationTitle - Success:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ChatService.updateConversationTitle - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			throw error;
		}
	}

	// Note: All documented endpoints are now implemented
}


