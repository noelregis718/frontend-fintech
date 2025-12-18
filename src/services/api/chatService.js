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
		// Axios timeout
		if (error?.code === 'ECONNABORTED') {
			return {
				success: false,
				data: null,
				message: 'Request timed out. The assistant may still be working — please try again in a moment.'
			};
		}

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
			console.log('✅ ChatService.getConversations - Raw response:', response);
			console.log('✅ ChatService.getConversations - Response data:', response.data);
			console.log('✅ ChatService.getConversations - Response data type:', typeof response.data);
			
			// Handle multiple possible response formats
			let conversations = [];
			
			// Try different response formats
			if (response.data?.success && Array.isArray(response.data.data)) {
				// Format: { success: true, data: [...] }
				conversations = response.data.data;
				console.log('📋 Found conversations in response.data.data:', conversations.length);
			} else if (Array.isArray(response.data?.data)) {
				// Format: { data: [...] }
				conversations = response.data.data;
				console.log('📋 Found conversations in response.data.data (no success):', conversations.length);
			} else if (Array.isArray(response.data?.conversations)) {
				// Format: { conversations: [...] }
				conversations = response.data.conversations;
				console.log('📋 Found conversations in response.data.conversations:', conversations.length);
			} else if (Array.isArray(response.data)) {
				// Format: [...] (direct array)
				conversations = response.data;
				console.log('📋 Found conversations as direct array:', conversations.length);
			} else if (response.data?.data?.conversations && Array.isArray(response.data.data.conversations)) {
				// Nested format
				conversations = response.data.data.conversations;
				console.log('📋 Found conversations in response.data.data.conversations:', conversations.length);
			}
			
			console.log('📋 Total conversations extracted:', conversations.length);
			console.log('📋 Conversation IDs:', conversations.map(c => c?.id || 'no-id'));
			
			// Transform each conversation to include messages if available
			const transformedConversations = conversations.map(conv => ({
				id: conv.id,
				title: conv.title || conv.name || 'Untitled Chat',
				messageCount: conv.messageCount || conv.message_count || (conv.messages?.length || 0),
				lastMessage: conv.lastMessage || conv.last_message || (conv.messages && conv.messages.length > 0 ? conv.messages[conv.messages.length - 1] : null),
				createdAt: conv.createdAt || conv.created_at,
				updatedAt: conv.updatedAt || conv.updated_at || conv.createdAt || conv.created_at,
				messages: conv.messages || []
			}));
			
			console.log('📋 Transformed conversations:', transformedConversations.length);
			
			return this.normalizeResponse({
				data: {
					conversations: transformedConversations,
					total: transformedConversations.length,
					success: true
				}
			}, 'Conversations fetched successfully');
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
		const conversationId = payload?.conversationId || payload?.conversation_id;
		
		// Build proper payload based on the ChatMessage schema
		const messagePayload = {
			// Required fields from ChatMessage schema
			message: payload.message || payload.text || payload.content || '',
			sender: payload.sender || 'user',
			messageType: payload.messageType || 'text',
			
			// Optional fields from ChatMessage schema
			...(payload.userId && { userId: payload.userId }),
			...(conversationId && { conversationId: conversationId }),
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
			// Single API call to the documented endpoint with extended timeout for AI processing
			const response = await apiClient.post('/chat/messages', messagePayload, {
				timeout: 60000 // Allow slower AI/tool-calling paths
			});
			console.log('✅ ChatService.sendMessage - Success:', response.data);
			
			const responseData = response.data?.data || response.data || {};
			const resolvedConversationId =
				responseData.conversationId ||
				responseData.conversation_id ||
				responseData.conversation?.id ||
				responseData.conversation?.conversationId ||
				responseData.conversation?.conversation_id ||
				conversationId ||
				'';

			// Transform response to match expected frontend format
			const transformedData = {
				// Map backend response to frontend format
				id: responseData.id || '',
				userId: responseData.userId || '',
				conversationId: resolvedConversationId,
				message: responseData.message || responseData.response || responseData.content || '',
				sender: responseData.sender || 'ai',
				messageType: responseData.messageType || 'text',
				metadata: responseData.metadata || null,
				aiModel: responseData.aiModel || null,
				processingTime: responseData.processingTime || null,
				feedbackRating: responseData.feedbackRating || null,
				isSensitive: responseData.isSensitive || false,
				parentMessageId: responseData.parentMessageId || null,
				createdAt: responseData.createdAt || new Date().toISOString()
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

	// Create a new conversation
	// Accepts either a title string or an options object (e.g. { title, ... })
	static async createConversation(titleOrOptions = null) {
		console.log('🚀 ChatService.createConversation - Creating new conversation');
		const title = typeof titleOrOptions === 'string' ? titleOrOptions : titleOrOptions?.title;
		
		const payload = {
			title: title || `Chat - ${new Date().toLocaleDateString()}`,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString()
		};

		try {
			const response = await apiClient.post('/chat/conversations', payload);
			console.log('✅ ChatService.createConversation - Success:', response.data);
			
			return { data: response.data };
		} catch (error) {
			console.error('❌ ChatService.createConversation - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			// If creation fails, return null - we'll let the backend create it when first message is sent
			return { data: null };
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


