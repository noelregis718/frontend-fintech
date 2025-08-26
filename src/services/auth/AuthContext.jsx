import React, { createContext, useContext, useEffect, useReducer, useRef } from 'react';
import { getToken, removeToken } from '../storage/tokenStorage';
import apiClient from '../api/apiClient';

const AuthContext = createContext();

const authReducer = (state, action) => {
	switch (action.type) {
		case 'LOGIN_SUCCESS':
			return { ...state, user: action.payload.user, token: action.payload.token, isAuthenticated: true, loading: false };
		case 'LOGOUT':
			return { ...state, user: null, token: null, isAuthenticated: false, loading: false };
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

	return (
		<AuthContext.Provider value={{ ...state, dispatch }}>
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


