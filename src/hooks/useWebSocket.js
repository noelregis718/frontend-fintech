import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

export function useWebSocket(path = '/ws', options = {}) {
	const socketRef = useRef(null);

	useEffect(() => {
		const base = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:3000';
		socketRef.current = io(base + path, { transports: ['websocket'], ...options });
		return () => {
			if (socketRef.current) socketRef.current.disconnect();
		};
	}, [path]);

	return socketRef;
}


