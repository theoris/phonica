import { computeWordDiff } from '../engine/wordDiff';
import type {
  AssessmentResult,
  BYOKKeys,
  PhonemeScore,
  STTAssessmentProvider,
  STTAssessmentRequest,
  UILocale
} from '../types/domain';
import { mapHttpError, ProviderError } from './errors';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result ?? '');
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = () => reject(new Error('Failed to encode audio blob'));
    reader.readAsDataURL(blob);
  });
}

export class OpenAIWhisperProvider implements STTAssessmentProvider {
  readonly id = 'openai-whisper' as const;
  readonly supportsPhonemes = false;
  readonly supportsTextFeedback = false;

  constructor(private readonly apiKey: string) {}

  isAvailable(): boolean {
    return this.apiKey.trim().length > 0;
  }

  async assess(req: STTAssessmentRequest): Promise<AssessmentResult> {
    if (!this.isAvailable()) {
      throw new ProviderError('OpenAI Whisper', 'config', 'OpenAI API key is missing.');
    }
    if (!req.audioBlob) {
      throw new ProviderError('OpenAI Whisper', 'config', 'Recorded audio is required.');
    }
    const form = new FormData();
    form.append('file', req.audioBlob, 'speech.webm');
    form.append('model', 'whisper-1');
    form.append('language', 'en');

    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}` },
      body: form
    });
    if (!res.ok) throw mapHttpError('OpenAI Whisper', res.status);
    const data = (await res.json()) as { text?: string };
    const transcript = data.text ?? '';
    const { wordStatuses, score } = computeWordDiff(req.targetText, transcript);
    return {
      providerId: this.id,
      transcript,
      overallScore: score,
      wordStatuses
    };
  }

  async testConnection(): Promise<void> {
    const res = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${this.apiKey}` }
    });
    if (!res.ok) throw mapHttpError('OpenAI', res.status);
  }

  stop(): void {}
}

export class AzureAssessmentProvider implements STTAssessmentProvider {
  readonly id = 'azure-assessment' as const;
  readonly supportsPhonemes = true;
  readonly supportsTextFeedback = false;

  constructor(
    private readonly subscriptionKey: string,
    private readonly region: string
  ) {}

  isAvailable(): boolean {
    return this.subscriptionKey.trim().length > 0 && this.region.trim().length > 0;
  }

  async assess(req: STTAssessmentRequest): Promise<AssessmentResult> {
    if (!this.isAvailable()) {
      throw new ProviderError('Azure Assessment', 'config', 'Azure Speech key or region is missing.');
    }
    if (!req.audioBlob) {
      throw new ProviderError('Azure Assessment', 'config', 'Recorded audio is required.');
    }
    const paConfig = btoa(
      JSON.stringify({
        ReferenceText: req.targetText,
        GradingSystem: 'HundredMark',
        Granularity: 'Phoneme',
        Dimension: 'Comprehensive'
      })
    );
    const res = await fetch(
      `https://${this.region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${req.accent}`,
      {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': this.subscriptionKey,
          'Content-Type': req.audioBlob.type || 'audio/wav',
          'Pronunciation-Assessment': paConfig
        },
        body: req.audioBlob
      }
    );
    if (!res.ok) throw mapHttpError('Azure Assessment', res.status);
    const json = (await res.json()) as {
      DisplayText?: string;
      NBest?: Array<{
        Display?: string;
        AccuracyScore?: number;
        FluencyScore?: number;
        CompletenessScore?: number;
        PronScore?: number;
        Words?: Array<{
          Word: string;
          Phonemes?: Array<{ Phoneme: string; AccuracyScore: number }>;
        }>;
      }>;
    };
    const best = json.NBest?.[0];
    const transcript = best?.Display ?? json.DisplayText ?? '';
    const { wordStatuses, score } = computeWordDiff(req.targetText, transcript);
    const phonemes: PhonemeScore[] = (best?.Words ?? []).flatMap((w) =>
      (w.Phonemes ?? []).map((p) => ({ phoneme: `${w.Word}:/${p.Phoneme}/`, accuracy: Math.round(p.AccuracyScore) }))
    );

    return {
      providerId: this.id,
      transcript,
      overallScore: Math.round(best?.PronScore ?? score),
      accuracyScore: best?.AccuracyScore ? Math.round(best.AccuracyScore) : undefined,
      fluencyScore: best?.FluencyScore ? Math.round(best.FluencyScore) : undefined,
      completenessScore: best?.CompletenessScore ? Math.round(best.CompletenessScore) : undefined,
      phonemes: phonemes.slice(0, 12),
      wordStatuses
    };
  }

  async testConnection(): Promise<void> {
    const res = await fetch(
      `https://${this.region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
      {
        method: 'POST',
        headers: { 'Ocp-Apim-Subscription-Key': this.subscriptionKey }
      }
    );
    if (!res.ok) throw mapHttpError('Azure Speech', res.status);
  }

  stop(): void {}
}

export class GeminiAudioProvider implements STTAssessmentProvider {
  readonly id = 'gemini-audio' as const;
  readonly supportsPhonemes = false;
  readonly supportsTextFeedback = true;

  constructor(private readonly apiKey: string) {}

  isAvailable(): boolean {
    return this.apiKey.trim().length > 0;
  }

  async assess(req: STTAssessmentRequest): Promise<AssessmentResult> {
    if (!this.isAvailable()) {
      throw new ProviderError('Gemini Audio', 'config', 'Gemini API key is missing.');
    }
    if (!req.audioBlob) {
      throw new ProviderError('Gemini Audio', 'config', 'Recorded audio is required.');
    }
    const base64Audio = await blobToBase64(req.audioBlob);
    const langInstruction = req.locale === 'th' ? 'Reply feedback in Thai.' : 'Reply feedback in English.';
    const prompt = `Target English sentence: "${req.targetText}". Listen to the recording and return JSON with keys: transcript (string), score (0-100 integer), feedback (concise pronunciation tip). ${langInstruction}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(this.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType: req.audioBlob.type || 'audio/webm', data: base64Audio } }
              ]
            }
          ],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );
    if (!res.ok) throw mapHttpError('Gemini Audio', res.status);
    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    const parsed = JSON.parse(raw) as { transcript?: string; score?: number; feedback?: string };
    const transcript = parsed.transcript ?? '';
    const { wordStatuses, score } = computeWordDiff(req.targetText, transcript);
    return {
      providerId: this.id,
      transcript,
      overallScore: typeof parsed.score === 'number' ? Math.round(parsed.score) : score,
      wordStatuses,
      feedbackText: parsed.feedback
    };
  }

  async testConnection(): Promise<void> {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(this.apiKey)}`
    );
    if (!res.ok) throw mapHttpError('Gemini', res.status);
  }

  stop(): void {}
}

export async function enrichTextWithBYOK(
  sentence: string,
  keys: BYOKKeys,
  locale: UILocale
): Promise<{ ipa: string; linkedText: string; translationEn: string; translationTh: string; tipEn: string; tipTh: string }> {
  const prompt = `For the English sentence "${sentence}", return JSON with keys: ipa, linkedText, translationEn (simple English meaning), translationTh (natural Thai translation), tipEn (pronunciation tip in English), tipTh (pronunciation tip in Thai). Locale priority: ${locale}.`;

  if (keys.geminiApiKey.trim()) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(keys.geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );
    if (!res.ok) throw mapHttpError('Gemini', res.status);
    const data = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    return JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}');
  }

  if (keys.openaiApiKey.trim()) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${keys.openaiApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }]
      })
    });
    if (!res.ok) throw mapHttpError('OpenAI', res.status);
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return JSON.parse(data.choices?.[0]?.message?.content ?? '{}');
  }

  throw new ProviderError('BYOK Enrichment', 'config', 'Configure an OpenAI or Gemini API key in Settings first.');
}
