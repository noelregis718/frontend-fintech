import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { AuthService } from '../../services/api/authService';
import { setToken as persistToken, setRefreshToken, removeToken, removeRefreshToken, getToken } from '../../services/storage/tokenStorage';
import { extractTokensFromResponse } from '../../utils/tokenUtils';

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
	try {
		const res = await AuthService.login(credentials);
		// Extract tokens using standardized utility
		const { accessToken: token, refreshToken, user } = extractTokensFromResponse(res);
		
		console.log('🔄 AuthSlice - Token extraction result:', {
			hasAccessToken: !!token,
			hasRefreshToken: !!refreshToken,
			accessTokenLength: token?.length || 0,
			refreshTokenLength: refreshToken?.length || 0
		});
		
		// Store both tokens
		if (token) persistToken(token);
		if (refreshToken) {
			console.log('🔄 AuthSlice - Storing refresh token');
			setRefreshToken(refreshToken);
		} else {
			console.warn('⚠️ AuthSlice - No refresh token to store');
		}
		
		return { user, token, refreshToken };
	} catch (e) {
		return rejectWithValue(e?.response?.data?.message || 'Login failed');
	}
});

const authSlice = createSlice({
	name: 'auth',
	initialState: {
		user: null,
		token: getToken(),
		isAuthenticated: Boolean(getToken()),
		loading: false,
		error: null,
	},
	reducers: {
		logout(state) {
			state.user = null;
			state.token = null;
			state.isAuthenticated = false;
			removeToken();
			removeRefreshToken();
		},
	},
	extraReducers: (builder) => {
		builder
			.addCase(loginUser.pending, (state) => {
				state.loading = true;
				state.error = null;
			})
			.addCase(loginUser.fulfilled, (state, action) => {
				state.loading = false;
				state.user = action.payload?.user || null;
				state.token = action.payload?.tokens?.access_token || null;
				state.isAuthenticated = Boolean(state.token);
			})
			.addCase(loginUser.rejected, (state, action) => {
				state.loading = false;
				state.error = action.payload || 'Login failed';
			});
	},
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;


