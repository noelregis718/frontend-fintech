import apiClient from './apiClient';

export class ChatService {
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
			
			// Transform response to match expected frontend format
			const transformedData = {
				// Map backend response to frontend format
				conversations: response.data.conversations || response.data || [],
				messages: response.data.messages || [],
				total: response.data.total || 0,
				limit: response.data.limit || 50,
				offset: response.data.offset || 0
			};
			
			return { data: transformedData };
		} catch (error) {
			console.error('❌ ChatService.getConversations - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			// Return empty data structure
			const emptyData = {
				conversations: [],
				messages: [],
				total: 0,
				limit: 50,
				offset: 0
			};
			
			return { data: emptyData };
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
			
			return { data: transformedData };
		} catch (error) {
			console.error('❌ ChatService.sendMessage - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			// Return error response structure
			const errorData = {
				id: '',
				userId: '',
				conversationId: '',
				message: 'I apologize, but I\'m having trouble connecting right now. Please try again in a moment.',
				sender: 'ai',
				messageType: 'text',
				metadata: null,
				aiModel: null,
				processingTime: null,
				feedbackRating: null,
				isSensitive: false,
				parentMessageId: null,
				createdAt: new Date().toISOString()
			};
			
			return { data: errorData };
		}
	}

	// Note: Removed all other methods to prevent multiple API calls
	// Only using the two documented endpoints as specified
}


