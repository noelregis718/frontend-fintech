import { renderHook, act } from '@testing-library/react';
import { useTransactions } from '../hooks/useTransactions';

test('useTransactions exposes shape', async () => {
  const { result } = renderHook(() => useTransactions());
  expect(result.current).toHaveProperty('transactions');
  expect(result.current).toHaveProperty('loading');
});


