import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { SettingsView } from './SettingsView';

describe('SettingsView', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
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
});
