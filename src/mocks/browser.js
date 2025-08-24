import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);

async function enableMocking() {
  // MSW completely disabled - using real backend API only
  console.log('🚫 MSW completely disabled - using real backend API for all data');
  return;
}

enableMocking();


