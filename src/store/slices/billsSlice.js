import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { BillService } from '../../services/api/billService';

export const fetchBills = createAsyncThunk('bills/fetch', async (params, { rejectWithValue }) => {
  try { const res = await BillService.getBills(params || {}); return res?.data?.data || []; }
  catch (e) { return rejectWithValue('Failed to load bills'); }
});

export const createBill = createAsyncThunk('bills/create', async (data, { dispatch, rejectWithValue }) => {
  try { await BillService.createBill(data); dispatch(fetchBills()); }
  catch (e) { return rejectWithValue('Failed to create bill'); }
});

export const updateBill = createAsyncThunk('bills/update', async ({ id, updates }, { dispatch, rejectWithValue }) => {
  try { await BillService.updateBill(id, updates); dispatch(fetchBills()); }
  catch (e) { return rejectWithValue('Failed to update bill'); }
});

const billsSlice = createSlice({
  name: 'bills',
  initialState: { items: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchBills.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchBills.fulfilled, (state, action) => { state.loading = false; state.items = action.payload; })
      .addCase(fetchBills.rejected, (state, action) => { state.loading = false; state.error = action.payload; });
  }
});

export default billsSlice.reducer;


