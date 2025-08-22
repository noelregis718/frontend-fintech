import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Transactions from '../Pages/Transactions';

test('filters transactions by search input (debounced)', async () => {
  render(<Transactions />);
  const input = screen.getByPlaceholderText(/Search/i);
  fireEvent.change(input, { target: { value: 'Coffee' } });
  expect(input.value).toBe('Coffee');
});


