import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Bills from '../Pages/Bills';

test('renders Add Bill button and opens form', () => {
  render(<Bills />);
  const btn = screen.getByText(/Add Bill/i);
  fireEvent.click(btn);
  expect(screen.getByLabelText(/Bill Name/i)).toBeInTheDocument();
});


