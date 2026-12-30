import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { LearnView } from './LearnView';

describe('LearnView', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders all 5 CEFR levels, order toggle, quick start CTA, and ID search in browser', () => {
    render(
      <AppProvider>
        <LearnView />
      </AppProvider>
    );
    for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1']) {
      expect(screen.getByRole('button', { name: new RegExp(lvl) })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: /เรียงตาม ID|By ID/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /สุ่มข้อ|Random/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /เริ่มฝึก|Start Practice/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /B1/ }));
    expect(screen.queryByText(/updated report this afternoon/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /ดูรายการประโยคทั้งหมด|Browse lessons/i }));
    expect(screen.getByText(/updated report this afternoon/i)).toBeInTheDocument();

    const search = screen.getByPlaceholderText(/ค้นหาด้วย ID|Search by ID/i);
    fireEvent.change(search, { target: { value: 'b1-050' } });
    expect(screen.getByText('b1-050')).toBeInTheDocument();
  });

  it('opens placement check modal', () => {
    render(
      <AppProvider>
        <LearnView />
      </AppProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /วัดระดับ|placement/i }));
    expect(screen.getByText(/ค้นหาระดับ|starting level/i)).toBeInTheDocument();
  });
});
