import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import './i18n/config';
import { App } from './App';

describe('App smoke test', () => {
  it('renders Phonica shell and Learn view', () => {
    render(<App />);
    expect(screen.getAllByText(/phonica/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /A1/ })).toBeInTheDocument();
  });
});
