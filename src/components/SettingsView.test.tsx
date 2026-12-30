import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { saveBYOKKeys, saveSettings, DEFAULT_SETTINGS } from '../db/settingsStore';
import { SettingsView } from './SettingsView';

describe('SettingsView', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses password masking for BYOK keys and clears them cleanly', () => {
    render(
      <AppProvider>
        <SettingsView />
      </AppProvider>
    );
    const openaiInput = screen.getByLabelText(/OpenAI API Key/i) as HTMLInputElement;
    expect(openaiInput.type).toBe('password');
    fireEvent.change(openaiInput, { target: { value: 'sk-demo-key' } });
    expect(openaiInput.value).toBe('sk-demo-key');

    fireEvent.click(screen.getByRole('button', { name: /ล้าง API Key|Clear All Keys/i }));
    expect(openaiInput.value).toBe('');
  });

  it('switches UI language between Thai and English', () => {
    render(
      <AppProvider>
        <SettingsView />
      </AppProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
  });

  it('tests both TTS and STT connections when both are BYOK providers', async () => {
    saveSettings({
      ...DEFAULT_SETTINGS,
      uiLocale: 'en',
      ttsProvider: 'openai-tts',
      sttProvider: 'gemini-audio'
    });
    saveBYOKKeys(
      {
        openaiApiKey: 'sk-test',
        azureSpeechKey: '',
        azureSpeechRegion: '',
        geminiApiKey: 'gm-test'
      },
      false
    );

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes('api.openai.com')) {
          return new Response('{}', { status: 200 });
        }
        if (url.includes('generativelanguage.googleapis.com')) {
          return new Response('{}', { status: 401 });
        }
        return new Response('{}', { status: 500 });
      });

    render(
      <AppProvider>
        <SettingsView />
      </AppProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Test Connection' }));

    await waitFor(() => {
      expect(screen.getByText(/TTS: OK · STT:/i)).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
