import { afterEach, describe, expect, it, vi } from 'vitest';
import { playAudioBlobSegment, rankVoicesForAccent } from './browserNativeTts';
import { isSpeechRecognitionSupported } from './browserNativeStt';
import { createSTTProvider, createTTSProvider } from './registry';
import { mapHttpError, ProviderError } from './errors';
import { DEFAULT_KEYS } from '../db/settingsStore';
import {
  AzureAssessmentProvider,
  enrichTextWithBYOK,
  GeminiAudioProvider,
  OpenAIWhisperProvider
} from './byokStt';
import { AzureTTSProvider, OpenAITTSProvider } from './byokTts';

function stubAudioEnvironment() {
  const createObjectURL = vi.fn(() => 'blob:mock-audio');
  const revokeObjectURL = vi.fn();
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL,
    revokeObjectURL
  });

  const mockAudio = {
    playbackRate: 1,
    currentTime: 0,
    onended: null as (() => void) | null,
    onerror: null as (() => void) | null,
    pause: vi.fn(),
    play: vi.fn(() => Promise.resolve())
  };
  vi.stubGlobal(
    'Audio',
    vi.fn(() => mockAudio)
  );
  return { mockAudio, revokeObjectURL };
}

describe('speech providers and registry', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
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
    expect(createSTTProvider('azure-assessment', DEFAULT_KEYS).isAvailable()).toBe(false);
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

  it('resolves playAudioBlobSegment promise promptly when stop() is called', async () => {
    const { mockAudio, revokeObjectURL } = stubAudioEnvironment();
    const player = playAudioBlobSegment(new Blob(['audio'], { type: 'audio/mpeg' }), 1);

    player.stop();
    await expect(player.promise).resolves.toBeUndefined();
    expect(mockAudio.pause).toHaveBeenCalledTimes(1);
    expect(mockAudio.onended).toBeNull();
    expect(mockAudio.onerror).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-audio');
  });

  it('encodes non-ASCII targetText safely and preserves 0 scores in AzureAssessmentProvider', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          DisplayText: 'café hello',
          NBest: [
            {
              Display: 'café hello',
              PronScore: 0,
              AccuracyScore: 0,
              FluencyScore: 0,
              CompletenessScore: 0,
              Words: []
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const targetText = 'café — “hello”';
    const provider = new AzureAssessmentProvider('  az-key  ', '  eastus  ');
    const result = await provider.assess({
      targetText,
      accent: 'en-US',
      locale: 'en',
      audioBlob: new Blob(['audio'], { type: 'audio/wav' })
    });

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toContain('https://eastus.stt.speech.microsoft.com/');
    const headers = init?.headers as Record<string, string>;
    expect(headers['Ocp-Apim-Subscription-Key']).toBe('az-key');

    const bytes = Uint8Array.from(atob(headers['Pronunciation-Assessment']), (c) => c.charCodeAt(0));
    const decoded = JSON.parse(new TextDecoder().decode(bytes)) as { ReferenceText: string };
    expect(decoded.ReferenceText).toBe(targetText);

    expect(result.overallScore).toBe(0);
    expect(result.accuracyScore).toBe(0);
    expect(result.fluencyScore).toBe(0);
    expect(result.completenessScore).toBe(0);
  });

  it('escapes XML entities in AzureTTSProvider SSML instead of stripping characters', async () => {
    const { mockAudio } = stubAudioEnvironment();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(new Blob(['mp3'], { type: 'audio/mpeg' }), { status: 200 })
    );

    const tts = new AzureTTSProvider('  az-key  ', '  westus2  ');
    const speakPromise = tts.speak({
      text: `rock & roll <"now">'s`,
      accent: 'en-US',
      speed: 1
    });

    // Wait a tick for fetch -> Audio creation, then trigger onended
    await vi.waitFor(() => expect(mockAudio.play).toHaveBeenCalledTimes(1));
    mockAudio.onended?.();
    await speakPromise;

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://westus2.tts.speech.microsoft.com/cognitiveservices/v1');
    expect((init?.headers as Record<string, string>)['Ocp-Apim-Subscription-Key']).toBe('az-key');
    expect(init?.body).toContain('rock &amp; roll &lt;&quot;now&quot;&gt;&apos;s');
  });

  it('trims padded credentials before sending Authorization headers', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ text: 'hello' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const whisper = new OpenAIWhisperProvider('  sk-test  ');
    await whisper.assess({
      targetText: 'hello',
      accent: 'en-US',
      locale: 'en',
      audioBlob: new Blob(['audio'], { type: 'audio/webm' })
    });

    const [, init] = fetchSpy.mock.calls[0];
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer sk-test');
  });

  it('throws ProviderError when GeminiAudioProvider or enrichTextWithBYOK receives malformed JSON', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: '{not valid json' }] } }]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: '["not-an-object"]' } }]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const gemini = new GeminiAudioProvider('  gem-key  ');
    await expect(
      gemini.assess({
        targetText: 'hello',
        accent: 'en-US',
        locale: 'en',
        audioBlob: new Blob(['audio'], { type: 'audio/webm' })
      })
    ).rejects.toMatchObject({ name: 'ProviderError', code: 'network' });

    await expect(
      enrichTextWithBYOK(
        'hello',
        { ...DEFAULT_KEYS, openaiApiKey: '  sk-test  ' },
        'en'
      )
    ).rejects.toBeInstanceOf(ProviderError);
  });

  it('throws ProviderError(config) from testConnection() when BYOK providers are unconfigured', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await expect(new OpenAITTSProvider('').testConnection()).rejects.toMatchObject({
      name: 'ProviderError',
      code: 'config'
    });
    await expect(new AzureTTSProvider('', '').testConnection()).rejects.toMatchObject({
      name: 'ProviderError',
      code: 'config'
    });
    await expect(new OpenAIWhisperProvider('').testConnection()).rejects.toMatchObject({
      name: 'ProviderError',
      code: 'config'
    });
    await expect(new AzureAssessmentProvider('', '').testConnection()).rejects.toMatchObject({
      name: 'ProviderError',
      code: 'config'
    });
    await expect(new GeminiAudioProvider('').testConnection()).rejects.toMatchObject({
      name: 'ProviderError',
      code: 'config'
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('sorts Azure pronunciation phonemes lowest-accuracy first before slicing', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          DisplayText: 'think',
          NBest: [
            {
              Display: 'think',
              PronScore: 70,
              Words: [
                {
                  Word: 'think',
                  Phonemes: [
                    { Phoneme: 'ih', AccuracyScore: 95 },
                    { Phoneme: 'th', AccuracyScore: 32 },
                    { Phoneme: 'k', AccuracyScore: 68 }
                  ]
                }
              ]
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const provider = new AzureAssessmentProvider('az-key', 'eastus');
    const result = await provider.assess({
      targetText: 'think',
      accent: 'en-US',
      locale: 'en',
      audioBlob: new Blob(['audio'], { type: 'audio/wav' })
    });

    expect(result.phonemes?.map((p) => p.accuracy)).toEqual([32, 68, 95]);
  });
});
