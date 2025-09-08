import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

export function useWebSocket(path = '/ws', options = {}) {
	const socketRef = useRef(null);

	useEffect(() => {
		const base = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:3000';
		
		// Try different WebSocket configurations
		const socketOptions = {
			transports: ['websocket', 'polling'], // Allow fallback to polling
			timeout: 5000, // 5 second timeout
			reconnection: true,
			reconnectionAttempts: 3,
			reconnectionDelay: 1000,
			...options
		};
		
		console.log('🔌 Attempting WebSocket connection to:', base + path);
		socketRef.current = io(base + path, socketOptions);
		
		// Add connection event listeners for debugging
		socketRef.current.on('connect', () => {
			console.log('✅ WebSocket connected successfully');
		});
		
		socketRef.current.on('connect_error', (error) => {
			console.error('❌ WebSocket connection error:', error);
		});
		
		socketRef.current.on('disconnect', (reason) => {
			console.log('🔌 WebSocket disconnected:', reason);
		});
		
		return () => {
			if (socketRef.current) {
				console.log('🔌 Disconnecting WebSocket...');
				socketRef.current.disconnect();
			}
		};
	}, [path]);

	return socketRef;
}


