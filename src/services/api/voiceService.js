import apiClient from './apiClient';

/**
 * Voice Service
 * Handles voice agent API interactions
 */
export class VoiceService {
    /**
     * Initialize a new voice session
     * @param {string} conversationId - Optional conversation ID
     * @returns {Promise<Object>} Voice session data
     */
    static async initializeSession(conversationId = null) {
        console.log('🚀 VoiceService.initializeSession');
        
        try {
            const payload = conversationId ? { conversationId } : {};
            const response = await apiClient.post('/voice/session', payload);
            
            console.log('✅ VoiceService.initializeSession - Success:', response.data);
            
            return {
                success: true,
                data: response.data,
                message: 'Voice session initialized successfully'
            };
        } catch (error) {
            console.error('❌ VoiceService.initializeSession - Error:', error.response?.data || error.message);
            
            return {
                success: false,
                data: null,
                error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to initialize voice session'
            };
        }
    }

    /**
     * Get voice session information
     * @param {string} sessionId - Voice session ID
     * @returns {Promise<Object>} Voice session data
     */
    static async getSessionInfo(sessionId) {
        console.log('🚀 VoiceService.getSessionInfo:', sessionId);
        
        try {
            const response = await apiClient.get(`/voice/session/${sessionId}`);
            
            console.log('✅ VoiceService.getSessionInfo - Success:', response.data);
            
            return {
                success: true,
                data: response.data,
                message: 'Voice session information retrieved successfully'
            };
        } catch (error) {
            console.error('❌ VoiceService.getSessionInfo - Error:', error.response?.data || error.message);
            
            return {
                success: false,
                data: null,
                error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to get voice session information'
            };
        }
    }

    /**
     * End voice session and save transcript
     * @param {string} sessionId - Voice session ID
     * @returns {Promise<Object>} Session end result
     */
    static async endSession(sessionId) {
        console.log('🚀 VoiceService.endSession:', sessionId);
        
        try {
            const response = await apiClient.delete(`/voice/session/${sessionId}`);
            
            console.log('✅ VoiceService.endSession - Success:', response.data);
            
            return {
                success: true,
                data: response.data,
                message: 'Voice session ended successfully'
            };
        } catch (error) {
            console.error('❌ VoiceService.endSession - Error:', error.response?.data || error.message);
            
            return {
                success: false,
                data: null,
                error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to end voice session'
            };
        }
    }
}

export default VoiceService;
