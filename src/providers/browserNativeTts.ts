import type { Accent, TTSProvider, TTSRequest } from '../types/domain';
import { ProviderError } from './errors';

export function rankVoicesForAccent(voices: SpeechSynthesisVoice[], accent: Accent): SpeechSynthesisVoice[] {
  const prefix = accent.split('-')[0].toLowerCase();
  return [...voices].sort((a, b) => scoreVoice(b, accent, prefix) - scoreVoice(a, accent, prefix));
}

function scoreVoice(voice: SpeechSynthesisVoice, accent: Accent, prefix: string): number {
  let score = 0;
  const lang = voice.lang.toLowerCase();
  if (lang === accent.toLowerCase()) score += 50;
  else if (lang.startsWith(prefix)) score += 20;
  if (/natural|neural|google|samantha|daniel|karen/i.test(voice.name)) score += 15;
  if (!voice.localService) score += 5;
  return score;
}

export function playAudioBlobSegment(
  blob: Blob,
  speed: number,
  startTimeSec?: number,
  endTimeSec?: number
): { promise: Promise<void>; stop: () => void } {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.playbackRate = speed;

  let stopped = false;
  let settled = false;
  let timer: number | undefined;
  let onLoadedMetadata: (() => void) | null = null;
  let resolvePromise: (() => void) | null = null;

  const cleanup = () => {
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timer = undefined;
    }
    if (onLoadedMetadata) {
      if (typeof audio.removeEventListener === 'function') {
        audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      }
      if (audio.onloadedmetadata === onLoadedMetadata) {
        audio.onloadedmetadata = null;
      }
      onLoadedMetadata = null;
    }
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    URL.revokeObjectURL(url);
  };

  const finish = () => {
    if (settled) return;
    settled = true;
    cleanup();
    resolvePromise?.();
  };

  const promise = new Promise<void>((resolve, reject) => {
    resolvePromise = resolve;
    audio.onended = () => {
      finish();
    };
    audio.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new ProviderError('Audio Player', 'network', 'Failed to play audio clip.'));
    };
    if (startTimeSec !== undefined) {
      const seekTarget = Math.max(0, startTimeSec);
      if (audio.readyState >= 1) {
        audio.currentTime = seekTarget;
      } else {
        onLoadedMetadata = () => {
          onLoadedMetadata = null;
          if (!stopped && !settled) {
            audio.currentTime = seekTarget;
          }
        };
        if (typeof audio.addEventListener === 'function') {
          audio.addEventListener('loadedmetadata', onLoadedMetadata, { once: true });
        } else {
          audio.onloadedmetadata = onLoadedMetadata;
        }
      }
    }
    void audio
      .play()
      .then(() => {
        if (stopped || settled) return;
        if (endTimeSec !== undefined && startTimeSec !== undefined && endTimeSec > startTimeSec) {
          const durationMs = ((endTimeSec - startTimeSec) / Math.max(0.25, speed)) * 1000;
          timer = window.setTimeout(() => {
            if (!stopped) {
              finish();
            }
          }, durationMs);
        }
      })
      .catch((err) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      });
  });

  return {
    promise,
    stop: () => {
      stopped = true;
      finish();
    }
  };
}

export class BrowserNativeTTSProvider implements TTSProvider {
  readonly id = 'browser-native' as const;
  private activeStop: (() => void) | null = null;

  isAvailable(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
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
      throw new ProviderError('Browser TTS', 'unsupported', 'Speech synthesis is unavailable in this browser.');
    }
    await new Promise<void>((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(req.text);
      utterance.lang = req.accent;
      utterance.rate = req.speed;
      const voices = window.speechSynthesis.getVoices();
      const preferred = rankVoicesForAccent(voices, req.accent)[0];
      if (preferred && preferred.lang.toLowerCase().startsWith('en')) {
        utterance.voice = preferred;
      }
      utterance.onend = () => resolve();
      utterance.onerror = () => reject(new ProviderError('Browser TTS', 'network', 'Speech synthesis failed.'));
      window.speechSynthesis.speak(utterance);
    });
  }

  stop(): void {
    this.activeStop?.();
    this.activeStop = null;
    if (this.isAvailable()) {
      window.speechSynthesis.cancel();
    }
  }
}
