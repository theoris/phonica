import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { IpaGuideView } from './IpaGuideView';

describe('IpaGuideView', () => {
  it('renders vocal tract SVG diagram, navigates symbols, and filters by category', () => {
    render(
      <AppProvider>
        <IpaGuideView />
      </AppProvider>
    );

    expect(screen.getByText('1 / 44')).toBeInTheDocument();
    expect(screen.getByRole('img')).toBeInTheDocument();

    // Navigate forward to second symbol
    fireEvent.click(screen.getByRole('button', { name: /ถัดไป|Next/i }));
    expect(screen.getByText('2 / 44')).toBeInTheDocument();

    // Filter to consonants (24) and open chart to jump to /θ/
    fireEvent.click(screen.getByRole('button', { name: /พยัญชนะ|Consonants/i }));
    expect(screen.getByText('1 / 24')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /ตารางสัญลักษณ์ IPA|IPA Chart/i }));
    fireEvent.click(screen.getByRole('button', { name: 'θ' }));
    expect(screen.getByText('/θ/')).toBeInTheDocument();
  });
});
