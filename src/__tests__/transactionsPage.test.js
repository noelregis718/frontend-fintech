import React from 'react';
import { render, screen } from '@testing-library/react';
import Transactions from '../Pages/Transactions';

test('renders Transactions header and search input', () => {
  render(<Transactions />);
  expect(screen.getByText(/Transactions/i)).toBeInTheDocument();
  expect(screen.getByPlaceholderText(/Search/i)).toBeInTheDocument();
});


