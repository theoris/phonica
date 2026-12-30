import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { TrickyWordsView } from './TrickyWordsView';

describe('TrickyWordsView', () => {
  it('switches between Mispronounced and Misspelled tabs, navigates, and checks spelling quiz', () => {
    render(
      <AppProvider>
        <TrickyWordsView />
      </AppProvider>
    );

    expect(screen.getByText('1 / 150')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'receipt' })).toBeInTheDocument();

    // Navigate next
    fireEvent.click(screen.getByRole('button', { name: /ถัดไป|Next/i }));
    expect(screen.getByText('2 / 150')).toBeInTheDocument();

    // Switch to Misspelled tab
    fireEvent.click(screen.getByRole('button', { name: /เขียนผิดบ่อย|Misspelled/i }));
    expect(screen.getByRole('heading', { name: 'accommodate' })).toBeInTheDocument();

    // Switch to Spelling Quiz mode
    fireEvent.click(screen.getByRole('button', { name: /ทดสอบสะกด|Spelling Quiz/i }));
    const input = screen.getByPlaceholderText(/พิมพ์คำสะกด|Type the correct spelling/i);
    fireEvent.change(input, { target: { value: 'accomodate' } });
    fireEvent.click(screen.getByRole('button', { name: /ตรวจคำตอบ|Check Answer/i }));
    expect(screen.getByText(/ยังไม่ใช่|Not quite/i)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'accommodate' } });
    fireEvent.click(screen.getByRole('button', { name: /ตรวจคำตอบ|Check Answer/i }));
    expect(screen.getByText(/ถูกต้อง|Correct!/i)).toBeInTheDocument();
  });

  it('searches by ID inside collapsible browse drawer', () => {
    render(
      <AppProvider>
        <TrickyWordsView />
      </AppProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /ดูรายการคำทั้งหมด|Browse all words/i }));
    const search = screen.getByPlaceholderText(/ค้นหาคำศัพท์|Search word/i);
    fireEvent.change(search, { target: { value: 'mp-150' } });
    expect(screen.getAllByText('mp-150').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: 'subtlety' })).toBeInTheDocument();
  });
});
