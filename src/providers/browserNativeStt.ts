import { computeWordDiff } from '../engine/wordDiff';
import type { AssessmentResult, STTAssessmentProvider, STTAssessmentRequest } from '../types/domain';
import { ProviderError } from './errors';

interface RecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionCtor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export class BrowserNativeSTTProvider implements STTAssessmentProvider {
  readonly id = 'browser-native' as const;
  readonly supportsPhonemes = false;
  readonly supportsTextFeedback = false;
  private activeRecognition: SpeechRecognitionInstance | null = null;

  isAvailable(): boolean {
    return isSpeechRecognitionSupported();
  }

  async assess(req: STTAssessmentRequest): Promise<AssessmentResult> {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      throw new ProviderError(
        'Browser SpeechRecognition',
        'unsupported',
        'Speech recognition is not supported in this browser.'
      );
    }
    this.stop();

    const transcript = await new Promise<string>((resolve, reject) => {
      const rec = new Ctor();
      this.activeRecognition = rec;
      rec.lang = req.accent;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      let settled = false;
      rec.onresult = (event) => {
        if (settled) return;
        settled = true;
        const text = event.results?.[0]?.[0]?.transcript ?? '';
        resolve(text);
      };
      rec.onerror = (event) => {
        if (settled) return;
        settled = true;
        const code = event.error === 'not-allowed' ? 'mic-denied' : 'network';
        reject(new ProviderError('Browser SpeechRecognition', code, `Speech recognition error: ${event.error}`));
      };
      rec.onend = () => {
        this.activeRecognition = null;
        if (!settled) {
          settled = true;
          resolve('');
        }
      };
      rec.start();
    });

    const { wordStatuses, score } = computeWordDiff(req.targetText, transcript);
    return {
      providerId: this.id,
      transcript,
      overallScore: score,
      wordStatuses
    };
  }

  stop(): void {
    this.activeRecognition?.stop();
    this.activeRecognition = null;
  }
}
