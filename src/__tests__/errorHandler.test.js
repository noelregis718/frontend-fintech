import { handleApiError } from '../utils/api/errorHandler';

test('handleApiError wraps network error', () => {
  const err = handleApiError({ request: {} });
  expect(err.name).toBe('ApiError');
});


