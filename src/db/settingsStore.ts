import { LEVEL_DEFAULTS } from '../content/levels';
import type { BYOKKeys, UserSettings } from '../types/domain';

const SETTINGS_KEY = 'phonica.settings';
const BYOK_KEY = 'phonica.byokKeys';

export const DEFAULT_SETTINGS: UserSettings = {
  uiLocale: 'th',
  activeLevel: 'A1',
  defaultMode: 'combined',
  practiceOrder: 'sequential',
  ttsProvider: 'browser-native',
  sttProvider: 'browser-native',
  sessionOnlyKeys: false,
  scaffolds: {
    ...LEVEL_DEFAULTS.A1.defaultScaffolds,
    speed: LEVEL_DEFAULTS.A1.defaultSpeed,
    accent: 'en-US'
  }
};

export const DEFAULT_KEYS: BYOKKeys = {
  openaiApiKey: '',
  azureSpeechKey: '',
  azureSpeechRegion: '',
  geminiApiKey: ''
};

function cloneDefaultSettings(): UserSettings {
  return {
    ...DEFAULT_SETTINGS,
    scaffolds: { ...DEFAULT_SETTINGS.scaffolds }
  };
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return cloneDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      scaffolds: {
        ...DEFAULT_SETTINGS.scaffolds,
        ...(parsed.scaffolds ?? {})
      }
    };
  } catch {
    return cloneDefaultSettings();
  }
}

export function saveSettings(settings: UserSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadBYOKKeys(sessionOnly: boolean): BYOKKeys {
  try {
    const store = sessionOnly ? sessionStorage : localStorage;
    const raw = store.getItem(BYOK_KEY);
    if (!raw) return { ...DEFAULT_KEYS };
    return { ...DEFAULT_KEYS, ...(JSON.parse(raw) as Partial<BYOKKeys>) };
  } catch {
    return { ...DEFAULT_KEYS };
  }
}

export function saveBYOKKeys(keys: BYOKKeys, sessionOnly: boolean): void {
  if (sessionOnly) {
    localStorage.removeItem(BYOK_KEY);
    sessionStorage.setItem(BYOK_KEY, JSON.stringify(keys));
  } else {
    sessionStorage.removeItem(BYOK_KEY);
    localStorage.setItem(BYOK_KEY, JSON.stringify(keys));
  }
}

export function clearBYOKKeys(): void {
  localStorage.removeItem(BYOK_KEY);
  sessionStorage.removeItem(BYOK_KEY);
}

export function migrateKeyStorageMode(currentKeys: BYOKKeys, toSessionOnly: boolean): void {
  saveBYOKKeys(currentKeys, toSessionOnly);
}
