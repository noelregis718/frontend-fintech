import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { AuthService } from '../../services/api/authService';
import { setToken as persistToken, removeToken, getToken } from '../../services/storage/tokenStorage';

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
	try {
		const res = await AuthService.login(credentials);
		// Backend returns { success, message, data: { user, tokens } }
		// normalize to support either res.data.tokens or res.data.data.tokens
		const payload = res?.data?.data || res?.data || {};
		const token = payload?.tokens?.access_token;
		if (token) persistToken(token);
		return payload || {};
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


