import React, { createContext, useContext, useEffect, useReducer, useRef } from 'react';
import { getToken, removeToken, removeRefreshToken } from '../storage/tokenStorage';
import apiClient from '../api/apiClient.js';

const AuthContext = createContext();

const authReducer = (state, action) => {
	switch (action.type) {
		case 'LOGIN_SUCCESS':
			return { ...state, user: action.payload.user, token: action.payload.token, isAuthenticated: true, loading: false };
		case 'LOGOUT':
			return { ...state, user: null, token: null, isAuthenticated: false, loading: false };
		case 'UPDATE_USER':
			return { ...state, user: action.payload };
		case 'LOADING':
			return { ...state, loading: true };
		default:
			return state;
	}
};

export function AuthProvider({ children }) {
	const [state, dispatch] = useReducer(authReducer, {
		user: null,
		token: getToken(),
		isAuthenticated: false,
		loading: true,
		error: null,
	});

	const mountedRef = useRef(true);

	useEffect(() => {
		const init = async () => {
			const token = getToken();
			if (!token) {
				return dispatch({ type: 'LOGOUT' });
			}

			try {
				const res = await apiClient.get('/users/profile');
				// Normalize response shape: backend may return { data: { user } } or { user }
				const payload = res?.data?.data || res?.data || {};
				const user = payload?.user || payload || null;
				dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
			} catch (e) {
				const status = e?.response?.status;
				if (status === 401) {
					removeToken();
					dispatch({ type: 'LOGOUT' });
					return;
				}
				
				// If we got here, profile failed. Treat as logged out.
				dispatch({ type: 'LOGOUT' });
			}
		};

		init();

		// Cleanup function to prevent state updates after unmount
		return () => {
			mountedRef.current = false;
		};
	}, []);

	const logout = async () => {
		console.log('🚪 Starting logout process...');
		
		// Always clear local storage and state first
		console.log('🧹 Clearing local authentication data...');
		removeToken();
		removeRefreshToken();
		dispatch({ type: 'LOGOUT' });
		console.log('✅ Local logout completed - user is now logged out');
		
		// Try to call the logout API endpoint (but don't wait for it)
		try {
			// Use a timeout to prevent hanging
			const timeoutPromise = new Promise((_, reject) => 
				setTimeout(() => reject(new Error('Logout timeout')), 5000)
			);
			
			await Promise.race([
				apiClient.post('/auth/logout'),
				timeoutPromise
			]);
			console.log('✅ Logout API call successful');
		} catch (error) {
			// Don't worry about API call failures - local logout is complete
			console.warn('⚠️ Logout API call failed (this is OK):', error.message);
		}
	};

	return (
		<AuthContext.Provider value={{ ...state, dispatch, logout }}>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const ctx = useContext(AuthContext);
	if (!ctx) {
		throw new Error('useAuth must be used within an AuthProvider');
	}
	return ctx;
}


