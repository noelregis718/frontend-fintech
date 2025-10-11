import React from 'react';
import { render, screen } from '@testing-library/react';
import Goals from '../Pages/Goals';
import { AuthProvider } from '../services/auth/AuthContext';

const renderWithProviders = (ui) => render(<AuthProvider>{ui}</AuthProvider>);

test('renders Goals header', () => {
  renderWithProviders(<Goals />);
  expect(screen.getByText(/Savings Goals/i)).toBeInTheDocument();
});


