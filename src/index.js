import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/common/ErrorBoundary';
import { AuthProvider } from './services/auth/AuthContext';
import { Provider } from 'react-redux';
import { store } from './store';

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
