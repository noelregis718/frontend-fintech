import React from 'react';
import { render, screen } from '@testing-library/react';
import Goals from '../Pages/Goals';

test('renders Goals header', () => {
  render(<Goals />);
  expect(screen.getByText(/Savings Goals/i)).toBeInTheDocument();
});


