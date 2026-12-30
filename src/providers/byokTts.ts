import { db } from '../db/database';
import type { Accent, TTSProvider, TTSRequest } from '../types/domain';
import { playAudioBlobSegment } from './browserNativeTts';
import { mapHttpError, ProviderError } from './errors';

const AZURE_VOICES: Record<Accent, string> = {
  'en-US': 'en-US-JennyNeural',
  'en-GB': 'en-GB-SoniaNeural',
  'en-AU': 'en-AU-NatashaNeural'
};

const XML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;'
};

function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => XML_ESCAPES[ch]);
}

export class OpenAITTSProvider implements TTSProvider {
  readonly id = 'openai-tts' as const;
  private activeStop: (() => void) | null = null;
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey.trim();
  }

  isAvailable(): boolean {
    return this.apiKey.length > 0;
  }

  async speak(req: TTSRequest): Promise<void> {
    this.stop();
    if (req.audioBlob) {
      const player = playAudioBlobSegment(req.audioBlob, req.speed, req.startTimeSec, req.endTimeSec);
      this.activeStop = player.stop;
      await player.promise;
      return;
    }
    if (!this.isAvailable()) {
      throw new ProviderError('OpenAI TTS', 'config', 'OpenAI API key is missing.');
    }

    const cacheId = `tts-openai-${req.accent}-${req.text.toLowerCase().trim()}`;
    let blob = (await db.mediaAssets.get(cacheId))?.blob;

    if (!blob) {
      const voice = req.accent === 'en-GB' ? 'fable' : req.accent === 'en-AU' ? 'nova' : 'alloy';
      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ model: 'tts-1', input: req.text, voice })
      });
      if (!res.ok) throw mapHttpError('OpenAI TTS', res.status);
      blob = await res.blob();
      await db.mediaAssets.put({
        id: cacheId,
        kind: 'tts-cache',
        mimeType: blob.type || 'audio/mpeg',
        blob,
        byteSize: blob.size,
        createdAt: Date.now()
      });
    }

    const player = playAudioBlobSegment(blob, req.speed);
    this.activeStop = player.stop;
    await player.promise;
  }

  async testConnection(): Promise<void> {
    const res = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${this.apiKey}` }
    });
    if (!res.ok) throw mapHttpError('OpenAI', res.status);
  }

  stop(): void {
    this.activeStop?.();
    this.activeStop = null;
  }
}

export class AzureTTSProvider implements TTSProvider {
  readonly id = 'azure-tts' as const;
  private activeStop: (() => void) | null = null;
  private readonly subscriptionKey: string;
  private readonly region: string;

  constructor(subscriptionKey: string, region: string) {
    this.subscriptionKey = subscriptionKey.trim();
    this.region = region.trim();
  }

  isAvailable(): boolean {
    return this.subscriptionKey.length > 0 && this.region.length > 0;
  }

  async speak(req: TTSRequest): Promise<void> {
    this.stop();
    if (req.audioBlob) {
      const player = playAudioBlobSegment(req.audioBlob, req.speed, req.startTimeSec, req.endTimeSec);
      this.activeStop = player.stop;
      await player.promise;
      return;
    }
    if (!this.isAvailable()) {
      throw new ProviderError('Azure TTS', 'config', 'Azure Speech key or region is missing.');
    }

    const voice = AZURE_VOICES[req.accent];
    const escaped = escapeXml(req.text);
    const ssml = `<speak version='1.0' xml:lang='${req.accent}'><voice name='${voice}'><prosody rate='${Math.round((req.speed - 1) * 100)}%'>${escaped}</prosody></voice></speak>`;

    const res = await fetch(`https://${this.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': this.subscriptionKey,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3'
      },
      body: ssml
    });
    if (!res.ok) throw mapHttpError('Azure TTS', res.status);
    const blob = await res.blob();
    const player = playAudioBlobSegment(blob, 1);
    this.activeStop = player.stop;
    await player.promise;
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

  stop(): void {
    this.activeStop?.();
    this.activeStop = null;
  }
}
