import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { SavingsGoalService } from '../../services/api/savingsGoalService';

export const fetchGoals = createAsyncThunk('goals/fetch', async (params, { rejectWithValue }) => {
  try { const res = await SavingsGoalService.getGoals(params || {}); return res?.data || []; }
  catch (e) { return rejectWithValue('Failed to load goals'); }
});

export const createGoal = createAsyncThunk('goals/create', async (data, { dispatch, rejectWithValue }) => {
  try { await SavingsGoalService.createGoal(data); dispatch(fetchGoals()); }
  catch (e) { return rejectWithValue('Failed to create goal'); }
});

export const updateGoal = createAsyncThunk('goals/update', async ({ id, updates }, { dispatch, rejectWithValue }) => {
  try { await SavingsGoalService.updateGoal(id, updates); dispatch(fetchGoals()); }
  catch (e) { return rejectWithValue('Failed to update goal'); }
});

const goalSlice = createSlice({
  name: 'goals',
  initialState: { items: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchGoals.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchGoals.fulfilled, (state, action) => { state.loading = false; state.items = action.payload; })
      .addCase(fetchGoals.rejected, (state, action) => { state.loading = false; state.error = action.payload; });
  }
});

export default goalSlice.reducer;


