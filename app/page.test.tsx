import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Home from './page';
import { siteConfig } from '@/lib/site-config';

describe('Home Page', () => {
  it('renders site branding', () => {
    render(<Home />);
    expect(screen.getAllByText(siteConfig.name).length).toBeGreaterThan(0);
    expect(screen.getAllByText(siteConfig.slogan).length).toBeGreaterThan(0);
  });
});
