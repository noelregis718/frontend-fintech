import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/common/ErrorBoundary';
import { AuthProvider } from './services/auth/AuthContext';
import { Provider } from 'react-redux';
import { store } from './store';

// small compatibility shim: map Vite's import.meta.env to process.env used by CRA-era code
if (typeof process === 'undefined' || !process.env) {
  // create a minimal process.env object
  window.process = { env: {} };
}
const _env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
process.env.NODE_ENV = process.env.NODE_ENV || _env.MODE || _env.NODE_ENV || 'development';
process.env.REACT_APP_MSW = process.env.REACT_APP_MSW || _env.REACT_APP_MSW || _env.VITE_REACT_APP_MSW;

const root = ReactDOM.createRoot(document.getElementById('root'));

const renderApp = () => {
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <Provider store={store}>
          <AuthProvider>
            <App />
            <Toaster position="top-right" />
          </AuthProvider>
        </Provider>
      </ErrorBoundary>
    </React.StrictMode>
  );
};

const shouldMock = process.env.NODE_ENV === 'development' && process.env.REACT_APP_MSW !== 'false';
if (shouldMock) {
  import('./mocks/browser').then(({ worker }) => {
    worker.start({ onUnhandledRequest: 'warn' }).finally(renderApp);
  });
} else {
  renderApp();
}
