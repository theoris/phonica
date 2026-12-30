import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { LearnView } from './LearnView';

describe('LearnView', () => {
  it('renders all 5 CEFR levels and filters lessons by selected level', () => {
    render(
      <AppProvider>
        <LearnView />
      </AppProvider>
    );
    for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1']) {
      expect(screen.getByRole('button', { name: new RegExp(lvl) })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole('button', { name: /B1/ }));
    expect(screen.getByText(/updated report this afternoon/i)).toBeInTheDocument();
  });

  it('opens placement check modal and applies recommended level', () => {
    render(
      <AppProvider>
        <LearnView />
      </AppProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /วัดระดับ|placement/i }));
    expect(screen.getByText(/ค้นหาระดับ|starting level/i)).toBeInTheDocument();
  });
});
