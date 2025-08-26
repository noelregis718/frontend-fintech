import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);

async function enableMocking() {
  if (process.env.NODE_ENV === 'development') {
    console.log('🚀 MSW enabled for development - using mock handlers');
    return worker.start({
      onUnhandledRequest: 'bypass', // Don't warn about unhandled requests
    });
  }
  console.log('🚫 MSW disabled - using real backend API for all data');
}

enableMocking();


