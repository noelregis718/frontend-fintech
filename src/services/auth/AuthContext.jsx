import React, { createContext, useContext, useEffect, useReducer } from 'react';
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

	useEffect(() => {
		const init = async () => {
			const token = getToken();
			if (!token) {
				return dispatch({ type: 'LOGOUT' });
			}
			let attempts = 0;
			while (attempts < 3) {
				try {
					const res = await apiClient.get('/users/profile');
					// Normalize response shape: backend may return { data: { user } } or { user }
					const payload = res?.data?.data || res?.data || {};
					const user = payload?.user || payload || null;
					dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
					return;
				} catch (e) {
					const status = e?.response?.status;
					if (status === 401) {
						removeToken();
						dispatch({ type: 'LOGOUT' });
						return;
					}
					attempts += 1;
					await new Promise(r => setTimeout(r, 400));
				}
			}
			// If we got here, profile failed repeatedly. Treat as logged out.
			dispatch({ type: 'LOGOUT' });
		};
		init();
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


