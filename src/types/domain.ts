export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type FocusTag =
  | 'final-consonants'
  | 'linking-sounds'
  | 'consonant-clusters'
  | 'reductions'
  | 'stress-intonation'
  | 'th-sound'
  | 'r-l-sound'
  | 'v-w-sound';

export type Accent = 'en-US' | 'en-GB' | 'en-AU';

export type PlaybackSpeed = 0.7 | 0.85 | 0.95 | 1 | 1.05 | 1.15;

export type PracticeMode = 'combined' | 'listening' | 'pronunciation';

export type PracticeOrder = 'sequential' | 'random';

export type ListeningSubMode = 'dictation' | 'fill-blank' | 'comprehension' | 'passive-loop';

export type PronunciationSubMode = 'drill' | 'shadowing';

export type TranslationMode = 'th' | 'en' | 'off';

export type UILocale = 'en' | 'th';

export type ActiveTab = 'learn' | 'ipa' | 'tricky' | 'practice' | 'library' | 'settings';

export type PhonemeCategory = 'short-vowel' | 'long-vowel' | 'diphthong' | 'consonant';

export type ArticulationPlace =
  | 'bilabial'
  | 'labiodental'
  | 'dental'
  | 'alveolar'
  | 'postalveolar'
  | 'palatal'
  | 'velar'
  | 'glottal'
  | 'vowel';

export type LipShape = 'spread' | 'neutral' | 'rounded' | 'pressed' | 'teeth-on-lip';

export interface PhonemeExample {
  word: string;
  ipa: string;
  highlight: string;
  meaning: LocalizedText;
}

export interface PhonemeEntry {
  id: string;
  symbol: string;
  category: PhonemeCategory;
  voiced: boolean;
  place: ArticulationPlace;
  lipShape: LipShape;
  tongueX: number;
  tongueY: number;
  nasal?: boolean;
  name: LocalizedText;
  howTo: LocalizedText;
  thaiMistake: LocalizedText;
  examples: PhonemeExample[];
}

export interface MispronouncedWord {
  id: string;
  word: string;
  ipa: string;
  commonWrong: LocalizedText;
  category: string;
  meaning: LocalizedText;
  tip: LocalizedText;
  example: string;
}

export interface MisspelledWord {
  id: string;
  word: string;
  ipa: string;
  commonWrong: string[];
  trapHighlight: string;
  category: string;
  meaning: LocalizedText;
  memoryTip: LocalizedText;
  example: string;
}

export type TTSProviderId = 'browser-native' | 'openai-tts' | 'azure-tts';

export type STTProviderId = 'browser-native' | 'azure-assessment' | 'openai-whisper' | 'gemini-audio';

export interface LocalizedText {
  en: string;
  th?: string;
  [locale: string]: string | undefined;
}

export interface ListeningQuestionOption {
  id: string;
  text: LocalizedText;
}

export interface ListeningQuestion {
  prompt: LocalizedText;
  options: ListeningQuestionOption[];
  answerId: string;
}

export interface LessonItem {
  id: string;
  deckId?: string;
  level: CEFRLevel;
  category: string;
  text: string;
  ipa: string;
  linkedText: string;
  focusTags: FocusTag[];
  translations: LocalizedText;
  tips: LocalizedText;
  listeningQuestion?: ListeningQuestion;
  mediaAssetId?: string;
  startTimeSec?: number;
  endTimeSec?: number;
}

export interface CustomDeck {
  id: string;
  title: string;
  level: CEFRLevel;
  sourceType: 'text' | 'audio';
  itemCount: number;
  createdAt: number;
}

export type MediaAssetKind = 'uploaded-audio' | 'tts-cache' | 'user-recording';

export interface MediaAsset {
  id: string;
  kind: MediaAssetKind;
  mimeType: string;
  blob: Blob;
  byteSize: number;
  relatedItemId?: string;
  createdAt: number;
}

export type WordStatus = 'correct' | 'substituted' | 'omitted' | 'inserted';

export interface WordDiffItem {
  word: string;
  spoken?: string;
  status: WordStatus;
}

export interface PhonemeScore {
  phoneme: string;
  accuracy: number;
}

export interface AssessmentResult {
  providerId: STTProviderId | 'self-assessment';
  transcript: string;
  overallScore: number;
  wordStatuses: WordDiffItem[];
  accuracyScore?: number;
  fluencyScore?: number;
  completenessScore?: number;
  phonemes?: PhonemeScore[];
  feedbackText?: string;
}

export interface PracticeAttempt {
  id?: number;
  itemId: string;
  deckId?: string;
  level: CEFRLevel;
  mode: PracticeMode;
  providerId: STTProviderId | 'self-assessment' | 'listening';
  score: number;
  wordStatuses?: WordDiffItem[];
  dictationAccuracy?: number;
  timestamp: number;
}

export interface WeakItem {
  itemId: string;
  level: CEFRLevel;
  errorCount: number;
  attempts: number;
  lastScore: number;
  lastPracticedAt: number;
}

export interface BYOKKeys {
  openaiApiKey: string;
  azureSpeechKey: string;
  azureSpeechRegion: string;
  geminiApiKey: string;
}

export interface ScaffoldSettings {
  showText: boolean;
  showIpa: boolean;
  translationMode: TranslationMode;
  showTips: boolean;
  speed: PlaybackSpeed;
  accent: Accent;
}

export interface UserSettings {
  uiLocale: UILocale;
  activeLevel: CEFRLevel;
  defaultMode: PracticeMode;
  practiceOrder: PracticeOrder;
  ttsProvider: TTSProviderId;
  sttProvider: STTProviderId;
  sessionOnlyKeys: boolean;
  scaffolds: ScaffoldSettings;
}

export interface LevelConfig {
  level: CEFRLevel;
  labelKey: string;
  defaultSpeed: PlaybackSpeed;
  defaultScaffolds: Omit<ScaffoldSettings, 'speed' | 'accent'>;
}

export interface TTSRequest {
  text: string;
  accent: Accent;
  speed: number;
  audioBlob?: Blob;
  startTimeSec?: number;
  endTimeSec?: number;
}

export interface TTSProvider {
  readonly id: TTSProviderId;
  isAvailable(): boolean;
  speak(req: TTSRequest): Promise<void>;
  stop(): void;
  testConnection?(): Promise<void>;
}

export interface STTAssessmentRequest {
  targetText: string;
  accent: Accent;
  locale: UILocale;
  audioBlob?: Blob;
}

export interface STTAssessmentProvider {
  readonly id: STTProviderId;
  readonly supportsPhonemes: boolean;
  readonly supportsTextFeedback: boolean;
  isAvailable(): boolean;
  assess(req: STTAssessmentRequest): Promise<AssessmentResult>;
  stop(): void;
  testConnection?(): Promise<void>;
}
