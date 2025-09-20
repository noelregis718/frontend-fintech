import React, { createContext, useContext, useEffect, useReducer, useRef } from 'react';
import { getToken, getRefreshToken, removeToken, removeRefreshToken, setToken, setRefreshToken, clearAllTokens } from '../storage/tokenStorage';
import { hasCompletedOnboarding } from '../storage/onboardingStorage';
import apiClient from '../api/apiClient.js';
import tokenRefreshService from './tokenRefreshService';
import cacheManager from '../../utils/cacheManager';

const AuthContext = createContext();

const authReducer = (state, action) => {
	switch (action.type) {
		case 'LOGIN_SUCCESS':
			return { ...state, user: action.payload.user, token: action.payload.token, isAuthenticated: true, loading: false };
		case 'TOKEN_REFRESHED':
			return { ...state, token: action.payload.access_token, user: action.payload.user || state.user };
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
	const unsubscribeRef = useRef(null);

	useEffect(() => {
		const init = async () => {
			console.log('🔄 AuthContext: Initializing authentication...');
			const token = getToken();
			
			if (!token) {
				console.log('❌ AuthContext: No token found, logging out');
				return dispatch({ type: 'LOGOUT' });
			}

			console.log('🔍 AuthContext: Token found, fetching user profile...');
			try {
				const res = await apiClient.get('/users/profile');
				console.log('✅ AuthContext: Profile fetch successful:', res?.data);
				
				// Normalize response shape: backend may return { data: { user } } or { user }
				const payload = res?.data?.data || res?.data || {};
				const user = payload?.user || payload || null;
				
				// Check and add onboarding status to user data
				const userWithOnboarding = {
					...user,
					onboardingCompleted: hasCompletedOnboarding(user) || user.onboardingCompleted || user.onboarding_completed
				};
				
				console.log('✅ AuthContext: User data extracted:', userWithOnboarding);
				dispatch({ type: 'LOGIN_SUCCESS', payload: { user: userWithOnboarding, token } });
				
				// Start automatic token refresh if we have both tokens
				const refreshToken = getRefreshToken();
				if (refreshToken) {
					console.log('🔄 AuthContext: Both tokens available, starting automatic token refresh service');
					tokenRefreshService.startAutomaticRefresh();
				} else {
					console.warn('⚠️ AuthContext: No refresh token available, cannot start automatic refresh');
				}
			} catch (e) {
				console.error('❌ AuthContext: Profile fetch failed:', e);
				const status = e?.response?.status;
				
				if (status === 401) {
					console.log('❌ AuthContext: 401 Unauthorized, removing token and logging out');
					clearAllTokens();
					dispatch({ type: 'LOGOUT' });
					return;
				}
				
				if (status === 429) {
					console.log('⚠️ AuthContext: 429 Rate limited, but token is valid - setting authenticated with minimal user data');
					// Rate limited but token is valid - create minimal user object
					const minimalUser = {
						id: 'user_from_token',
						email: 'user@example.com',
						full_name: 'User',
						subscription_tier: 'free',
						onboardingCompleted: hasCompletedOnboarding({ id: 'user_from_token', email: 'user@example.com' })
					};
					dispatch({ type: 'LOGIN_SUCCESS', payload: { user: minimalUser, token } });
					return;
				}
				
				// For other errors, still try to authenticate with minimal data
				console.log('⚠️ AuthContext: Other error, but token exists - setting authenticated with minimal user data');
				const minimalUser = {
					id: 'user_from_token',
					email: 'user@example.com',
					full_name: 'User',
					subscription_tier: 'free',
					onboardingCompleted: hasCompletedOnboarding({ id: 'user_from_token', email: 'user@example.com' })
				};
				dispatch({ type: 'LOGIN_SUCCESS', payload: { user: minimalUser, token } });
			}
		};

		init();

		// Subscribe to token refresh events for infinite cycle
		unsubscribeRef.current = tokenRefreshService.subscribe((tokenData) => {
			if (tokenData.logout) {
				console.log('🚪 AuthContext: Infinite refresh cycle ended - logout triggered:', tokenData.reason);
				dispatch({ type: 'LOGOUT' });
			} else if (tokenData.access_token) {
				console.log('🔄 AuthContext: Token refreshed automatically - infinite cycle continues');
				dispatch({ type: 'TOKEN_REFRESHED', payload: tokenData });
			}
		});

		// Cleanup function to prevent state updates after unmount
		return () => {
			mountedRef.current = false;
			if (unsubscribeRef.current) {
				unsubscribeRef.current();
				unsubscribeRef.current = null;
			}
		};
	}, []);

	const logout = async () => {
		console.log('🚪 Starting logout process - stopping infinite refresh cycle...');
		
		// Get user ID before clearing tokens for cache cleanup
		const currentUserId = cacheManager.getCurrentUserId();
		console.log('🔍 Current user ID for cache cleanup:', currentUserId);
		
		// Stop automatic token refresh (infinite cycle)
		tokenRefreshService.stopAutomaticRefresh();
		
		// Clear user-specific cache BEFORE clearing tokens
		if (currentUserId) {
			console.log('🧹 Clearing user-specific cache for user:', currentUserId);
			cacheManager.clearUserCache(currentUserId);
		}
		
		// Always clear local storage and state first
		console.log('🧹 Clearing local authentication data...');
		clearAllTokens();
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


