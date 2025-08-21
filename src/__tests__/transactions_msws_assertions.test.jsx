import React from 'react';
import { render, screen, within } from '@testing-library/react';
import Transactions from '../Pages/Transactions';

test('renders mocked transactions rows', async () => {
  render(<Transactions />);
  const rows = await screen.findAllByRole('row');
  expect(rows.length).toBeGreaterThan(1);
});


