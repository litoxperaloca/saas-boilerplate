import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Home from './app/page';

describe('Home Page', () => {
  it('renders the heading', () => {
    render(<Home />);
    const heading = screen.getByText(/The ultimate starting point/i);
    expect(heading).toBeInTheDocument();
  });
});
