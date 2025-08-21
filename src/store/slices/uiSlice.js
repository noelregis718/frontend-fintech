import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: { theme: 'light', toast: null },
  reducers: {
    setTheme(state, action) { state.theme = action.payload; },
    showToast(state, action) { state.toast = action.payload; },
    clearToast(state) { state.toast = null; }
  }
});

export const { setTheme, showToast, clearToast } = uiSlice.actions;
export default uiSlice.reducer;


