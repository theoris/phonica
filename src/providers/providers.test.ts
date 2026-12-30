import { afterEach, describe, expect, it, vi } from 'vitest';
import { rankVoicesForAccent } from './browserNativeTts';
import { isSpeechRecognitionSupported } from './browserNativeStt';
import { createSTTProvider, createTTSProvider } from './registry';
import { mapHttpError, ProviderError } from './errors';
import { DEFAULT_KEYS } from '../db/settingsStore';
import { OpenAIWhisperProvider } from './byokStt';

describe('speech providers and registry', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ranks matching accent natural voices first', () => {
    const voices = [
      { name: 'Generic', lang: 'en-US', localService: true } as SpeechSynthesisVoice,
      { name: 'Google UK English Female', lang: 'en-GB', localService: false } as SpeechSynthesisVoice,
      { name: 'Microsoft Natural US', lang: 'en-US', localService: false } as SpeechSynthesisVoice
    ];
    const ranked = rankVoicesForAccent(voices, 'en-GB');
    expect(ranked[0].lang).toBe('en-GB');
  });

  it('detects missing SpeechRecognition safely in jsdom', () => {
    expect(isSpeechRecognitionSupported()).toBe(false);
    const provider = createSTTProvider('browser-native', DEFAULT_KEYS);
    expect(provider.isAvailable()).toBe(false);
  });

  it('creates BYOK providers and marks them unavailable without keys', () => {
    expect(createTTSProvider('openai-tts', DEFAULT_KEYS).isAvailable()).toBe(false);
    expect(createTTSProvider('azure-tts', DEFAULT_KEYS).isAvailable()).toBe(false);
    expect(createSTTProvider('openai-whisper', DEFAULT_KEYS).isAvailable()).toBe(false);
    expect(createSTTProvider('gemini-audio', DEFAULT_KEYS).isAvailable()).toBe(false);
  });

  it('maps HTTP status codes into actionable ProviderErrors', () => {
    expect(mapHttpError('OpenAI', 401)).toBeInstanceOf(ProviderError);
    expect(mapHttpError('OpenAI', 401).code).toBe('auth');
    expect(mapHttpError('Azure', 429).code).toBe('rate-limit');
  });

  it('computes word diff from mocked OpenAI Whisper transcription', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ text: 'good morning how are you' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );
    const whisper = new OpenAIWhisperProvider('sk-test');
    const result = await whisper.assess({
      targetText: 'Good morning, how are you?',
      accent: 'en-US',
      locale: 'th',
      audioBlob: new Blob(['audio'], { type: 'audio/webm' })
    });
    expect(result.overallScore).toBe(100);
    expect(result.providerId).toBe('openai-whisper');
  });
});
