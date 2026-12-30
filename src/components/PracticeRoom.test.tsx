import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { PracticeRoom } from './PracticeRoom';

describe('PracticeRoom', () => {
  it('renders fallback banner when Browser SpeechRecognition is unavailable', () => {
    render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );
    expect(screen.getByText(/ไม่รองรับระบบรู้จำเสียง|unavailable in this browser/i)).toBeInTheDocument();
  });

  it('toggles Text, IPA, and Translation TH/EN/OFF in ControlBar', () => {
    render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );
    const textBtn = screen.getByRole('button', { name: /ข้อความ|Text/i });
    fireEvent.click(textBtn);
    expect(screen.getByText(/• • •/)).toBeInTheDocument();

    const enTransBtn = screen.getByRole('button', { name: /^EN$/i });
    fireEvent.click(enTransBtn);
    expect(screen.getByText(/friendly greeting/i)).toBeInTheDocument();
  });
});
