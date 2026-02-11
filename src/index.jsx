import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/common/ErrorBoundary';
import { AuthProvider } from './services/auth/AuthContext';
import { FinancialDataProvider } from './contexts/FinancialDataContext';
import { Provider } from 'react-redux';
import { store } from './store';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// small compatibility shim: map Vite's import.meta.env to process.env used by CRA-era code
if (typeof process === 'undefined' || !process.env) {
  // create a minimal process.env object
  window.process = { env: {} };
}
const _env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
process.env.NODE_ENV = process.env.NODE_ENV || _env.MODE || _env.NODE_ENV || 'development';
process.env.REACT_APP_MSW = 'false'; // Disable MSW to use real backend API
process.env.REACT_APP_API_URL = _env.VITE_API_URL || 'https://ankfin.com/api/'; // Use nginx proxy API URL

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1
    }
  }
});

const root = ReactDOM.createRoot(document.getElementById('root'));

const renderApp = () => {
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <Provider store={store}>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <FinancialDataProvider>
                <App />
                <Toaster
                  position="top-right"
                  containerStyle={{ zIndex: 99999 }}
                  toastOptions={{
                    success: {
                      icon: null,
                    },
                    error: {
                      icon: null,
                    },
                    loading: {
                      icon: null,
                    },
                  }}
                />
              </FinancialDataProvider>
            </AuthProvider>
          </QueryClientProvider>
        </Provider>
      </ErrorBoundary>
    </React.StrictMode>
  );
};

// Initialize MSW for development
if (process.env.NODE_ENV === 'development' && process.env.REACT_APP_MSW === 'true') {
  import('./mocks/browser').then(() => {
    console.log('🚀 Starting AnkFin with MSW enabled for development');
    renderApp();
  });
} else {
  console.log('🚀 Starting AnkFin with real backend API:', process.env.REACT_APP_API_URL);
  renderApp();
}
