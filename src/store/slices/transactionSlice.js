import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { TransactionService } from '../../services/api/transactionService';

export const fetchTransactions = createAsyncThunk(
  'transactions/fetch',
  async (params, { rejectWithValue }) => {
    try {
      const res = await TransactionService.getTransactions(params || {});
      return res?.data || [];
    } catch (e) {
      return rejectWithValue(e?.response?.data?.message || 'Failed to load transactions');
    }
  }
);

const transactionSlice = createSlice({
  name: 'transactions',
  initialState: { items: [], loading: false, error: null, params: { page: 1, limit: 20 } },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransactions.pending, (state) => {
        state.loading = true; state.error = null;
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.loading = false; state.items = action.payload;
      })
      .addCase(fetchTransactions.rejected, (state, action) => {
        state.loading = false; state.error = action.payload;
      });
  }
});

export default transactionSlice.reducer;


