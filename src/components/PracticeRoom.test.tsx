import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { AudioRecorderService } from '../providers/audioRecorder';
import { BrowserNativeSTTProvider } from '../providers/browserNativeStt';
import { BrowserNativeTTSProvider } from '../providers/browserNativeTts';
import { PracticeRoom } from './PracticeRoom';

describe('PracticeRoom', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
  });

  it('renders fallback banner when Browser SpeechRecognition is unavailable', () => {
    render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );
    expect(screen.getByText(/ไม่รองรับระบบรู้จำเสียง|unavailable in this browser/i)).toBeInTheDocument();
  });

  it('toggles Text, IPA & Linking, Translation TH/EN/OFF, and Tips in ControlBar', () => {
    render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );

    // ControlBar starts collapsed; open it first
    const drawerBtn = screen.getByRole('button', { name: /ตั้งค่าการแสดงผล|Display & Audio/i });
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(drawerBtn);
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'true');

    // Text toggle
    expect(screen.getByText('Good morning, how are you?')).toBeInTheDocument();
    const textBtn = screen.getByRole('button', { name: /ข้อความ|Text/i });
    fireEvent.click(textBtn);
    expect(screen.getByText(/• • •/)).toBeInTheDocument();
    expect(screen.queryByText('Good morning, how are you?')).not.toBeInTheDocument();
    fireEvent.click(textBtn);
    expect(screen.getByText('Good morning, how are you?')).toBeInTheDocument();

    // IPA & Linking toggle
    expect(screen.getByText('/ɡʊd ˈmɔːrnɪŋ haʊ ɑːr juː/')).toBeInTheDocument();
    expect(screen.getByText('Good morning, how-ar-you?')).toBeInTheDocument();
    const ipaBtn = screen.getByRole('button', { name: /IPA/i });
    fireEvent.click(ipaBtn);
    expect(screen.queryByText('/ɡʊd ˈmɔːrnɪŋ haʊ ɑːr juː/')).not.toBeInTheDocument();
    expect(screen.queryByText('Good morning, how-ar-you?')).not.toBeInTheDocument();
    fireEvent.click(ipaBtn);
    expect(screen.getByText('/ɡʊd ˈmɔːrnɪŋ haʊ ɑːr juː/')).toBeInTheDocument();

    // Translation TH / EN / OFF toggle
    expect(screen.getByText(/สวัสดีตอนเช้าครับ\/ค่ะ/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^EN$/i }));
    expect(screen.getByText(/friendly greeting/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^(OFF|ปิด)$/i }));
    expect(screen.queryByText(/friendly greeting/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/สวัสดีตอนเช้าครับ\/ค่ะ/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^TH$/i }));
    expect(screen.getByText(/สวัสดีตอนเช้าครับ\/ค่ะ/)).toBeInTheDocument();

    // Tips toggle
    expect(screen.getByText(/ออกเสียงท้ายคำ 'Good'|Keep the final \/d\//i)).toBeInTheDocument();
    const tipsBtn = screen.getByRole('button', { name: /คำแนะนำ|Tips/i });
    fireEvent.click(tipsBtn);
    expect(screen.queryByText(/ออกเสียงท้ายคำ 'Good'|Keep the final \/d\//i)).not.toBeInTheDocument();
    fireEvent.click(tipsBtn);
    expect(screen.getByText(/ออกเสียงท้ายคำ 'Good'|Keep the final \/d\//i)).toBeInTheDocument();
  });

  it('guards keyboard shortcuts against modifier keys and listening mode', () => {
    const startSpy = vi.spyOn(AudioRecorderService.prototype, 'start').mockResolvedValue(undefined);

    render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );

    // Ctrl+N must NOT advance sessionIndex
    fireEvent.keyDown(window, { key: 'n', ctrlKey: true });
    expect(screen.getByText('Good morning, how are you?')).toBeInTheDocument();

    // Plain 'n' advances to item 2
    fireEvent.keyDown(window, { key: 'n' });
    expect(screen.getByText('Think about this tree.')).toBeInTheDocument();

    // ArrowLeft goes back, ArrowRight advances
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByText('Good morning, how are you?')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('Think about this tree.')).toBeInTheDocument();

    // Switch to listening mode: 'r' must be ignored
    fireEvent.click(screen.getByRole('button', { name: /ฟังอย่างเดียว|Listening Only/i }));
    fireEvent.keyDown(window, { key: 'r' });
    expect(startSpy).not.toHaveBeenCalled();
  });

  it('keeps passive loop active when advancing to the next item', async () => {
    vi.useFakeTimers();
    vi.spyOn(BrowserNativeTTSProvider.prototype, 'speak').mockResolvedValue(undefined);
    vi.spyOn(BrowserNativeTTSProvider.prototype, 'stop').mockImplementation(() => {});

    render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /ฟังอย่างเดียว|Listening Only/i }));
    fireEvent.click(screen.getByRole('button', { name: /ฟังวนซ้ำ|Passive Loop/i }));
    fireEvent.click(screen.getByRole('button', { name: /เริ่มเล่นวน|Start Loop/i }));

    expect(screen.getByRole('button', { name: /หยุดเล่นวน|Stop Loop/i })).toBeInTheDocument();
    expect(screen.getByText('Good morning, how are you?')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(950);
    });

    expect(screen.getByText('Think about this tree.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /หยุดเล่นวน|Stop Loop/i })).toBeInTheDocument();
  });

  it('falls back to self-assessment when runtime browser SpeechRecognition rejects', async () => {
    (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = function MockRecognition() {};
    vi.spyOn(AudioRecorderService.prototype, 'start').mockResolvedValue(undefined);
    vi.spyOn(BrowserNativeSTTProvider.prototype, 'assess').mockRejectedValue(new Error('network'));

    render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );

    // Self-assessment buttons should not be shown initially while SpeechRecognition is supported
    expect(screen.queryByRole('button', { name: /พูดได้แล้ว|Got it/i })).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /อัดเสียง|Record/i }));
    });

    expect(screen.getByRole('button', { name: /พูดได้แล้ว|Got it/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ฝึกอีกครั้ง|Practice again/i })).toBeInTheDocument();
  });

  it('cleans up TTS playback and recorder on unmount', () => {
    const stopSpy = vi.spyOn(BrowserNativeTTSProvider.prototype, 'stop').mockImplementation(() => {});
    const cancelSpy = vi.spyOn(AudioRecorderService.prototype, 'cancel').mockImplementation(() => {});

    const { unmount } = render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );

    unmount();
    expect(stopSpy).toHaveBeenCalledTimes(1);
    expect(cancelSpy).toHaveBeenCalledTimes(1);
  });

  it('supports horizontal touch swipe navigation between pages', () => {
    render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );

    const card = screen.getByText('Good morning, how are you?');
    expect(screen.getByText('1 / 50')).toBeInTheDocument();

    // Swipe left -> next page
    fireEvent.touchStart(card, { touches: [{ clientX: 250, clientY: 120 }] });
    fireEvent.touchEnd(card, { changedTouches: [{ clientX: 120, clientY: 125 }] });
    expect(screen.getByText('Think about this tree.')).toBeInTheDocument();
    expect(screen.getByText('2 / 50')).toBeInTheDocument();

    // Swipe right -> previous page
    const card2 = screen.getByText('Think about this tree.');
    fireEvent.touchStart(card2, { touches: [{ clientX: 100, clientY: 120 }] });
    fireEvent.touchEnd(card2, { changedTouches: [{ clientX: 220, clientY: 122 }] });
    expect(screen.getByText('Good morning, how are you?')).toBeInTheDocument();
    expect(screen.getByText('1 / 50')).toBeInTheDocument();
  });
});
