import React from 'react';
import { render, screen } from '@testing-library/react';
import Analytics from '../Pages/Analytics';

test('renders Analytics and filters', () => {
  render(<Analytics />);
  expect(screen.getByText(/Spending Analytics/i)).toBeInTheDocument();
});


