import React from 'react';
import { render, screen } from '@testing-library/react';
import Bills from '../Pages/Bills';

test('renders Bills header', () => {
  render(<Bills />);
  expect(screen.getByText(/Bills & Auto-Pay/i)).toBeInTheDocument();
});


