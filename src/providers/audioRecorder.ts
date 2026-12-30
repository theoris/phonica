import { ProviderError } from './errors';

export interface RecordingResult {
  blob: Blob;
  peaks: number[];
  durationMs: number;
}

export function extractPeaksFromSamples(samples: Float32Array, bucketCount = 48): number[] {
  if (samples.length === 0) return Array(bucketCount).fill(0.08);
  const blockSize = Math.max(1, Math.floor(samples.length / bucketCount));
  const peaks: number[] = [];
  for (let i = 0; i < bucketCount; i++) {
    let max = 0;
    const start = i * blockSize;
    const end = Math.min(samples.length, start + blockSize);
    for (let j = start; j < end; j++) {
      const abs = Math.abs(samples[j]);
      if (abs > max) max = abs;
    }
    peaks.push(Math.max(0.06, Math.min(1, max)));
  }
  return peaks;
}

export class AudioRecorderService {
  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;

  isSupported(): boolean {
    return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== 'undefined';
  }

  async start(): Promise<void> {
    if (!this.isSupported()) {
      throw new ProviderError('Microphone', 'unsupported', 'Audio recording is not supported in this browser.');
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      throw new ProviderError('Microphone', 'mic-denied', 'Microphone permission denied or HTTPS is required.');
    }
    this.chunks = [];
    this.startedAt = Date.now();
    this.recorder = new MediaRecorder(this.stream);
    this.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.chunks.push(event.data);
    };
    this.recorder.start();
  }

  async stop(): Promise<RecordingResult> {
    const recorder = this.recorder;
    if (!recorder) {
      throw new ProviderError('Microphone', 'config', 'Recorder is not active.');
    }
    const durationMs = Math.max(0, Date.now() - this.startedAt);
    let blob: Blob;
    try {
      blob = await new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => {
          resolve(new Blob(this.chunks, { type: recorder.mimeType || 'audio/webm' }));
        };
        recorder.onerror = () => {
          reject(new ProviderError('Microphone', 'network', 'Recording failed.'));
        };
        try {
          recorder.stop();
        } catch (err) {
          reject(err);
        }
      });
    } finally {
      this.cleanupStream();
    }
    const peaks = await this.decodePeaks(blob);
    return { blob, peaks, durationMs };
  }

  cancel(): void {
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.stop();
    }
    this.cleanupStream();
  }

  private cleanupStream(): void {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.recorder = null;
  }

  private async decodePeaks(blob: Blob): Promise<number[]> {
    let ctx: AudioContext | null = null;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return extractPeaksFromSamples(new Float32Array(0));
      ctx = new AudioCtx();
      const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
      return extractPeaksFromSamples(buffer.getChannelData(0));
    } catch {
      return Array.from({ length: 48 }, (_, i) => 0.15 + Math.abs(Math.sin(i * 0.45)) * 0.65);
    } finally {
      if (ctx) {
        try {
          await ctx.close();
        } catch {
          // ignore close errors
        }
      }
    }
  }
}
