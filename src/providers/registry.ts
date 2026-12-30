import type {
  BYOKKeys,
  STTAssessmentProvider,
  STTProviderId,
  TTSProvider,
  TTSProviderId
} from '../types/domain';
import { BrowserNativeSTTProvider } from './browserNativeStt';
import { BrowserNativeTTSProvider } from './browserNativeTts';
import { AzureAssessmentProvider, GeminiAudioProvider, OpenAIWhisperProvider } from './byokStt';
import { AzureTTSProvider, OpenAITTSProvider } from './byokTts';

export function createTTSProvider(id: TTSProviderId, keys: BYOKKeys): TTSProvider {
  switch (id) {
    case 'openai-tts':
      return new OpenAITTSProvider(keys.openaiApiKey);
    case 'azure-tts':
      return new AzureTTSProvider(keys.azureSpeechKey, keys.azureSpeechRegion);
    case 'browser-native':
    default:
      return new BrowserNativeTTSProvider();
  }
}

export function createSTTProvider(id: STTProviderId, keys: BYOKKeys): STTAssessmentProvider {
  switch (id) {
    case 'openai-whisper':
      return new OpenAIWhisperProvider(keys.openaiApiKey);
    case 'azure-assessment':
      return new AzureAssessmentProvider(keys.azureSpeechKey, keys.azureSpeechRegion);
    case 'gemini-audio':
      return new GeminiAudioProvider(keys.geminiApiKey);
    case 'browser-native':
    default:
      return new BrowserNativeSTTProvider();
  }
}
