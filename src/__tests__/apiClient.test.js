import { render } from '@testing-library/react';
import apiClient from '../services/api/apiClient';

test('apiClient sets baseURL', () => {
  expect(apiClient.defaults.baseURL).toBeDefined();
});


