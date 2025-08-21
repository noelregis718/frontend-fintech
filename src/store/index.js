import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import transactionReducer from './slices/transactionSlice';
import goalReducer from './slices/goalSlice';
import uiReducer from './slices/uiSlice';
import billsReducer from './slices/billsSlice';

export const store = configureStore({
	reducer: {
		auth: authReducer,
		transactions: transactionReducer,
		goals: goalReducer,
		ui: uiReducer,
		bills: billsReducer,
	},
});


