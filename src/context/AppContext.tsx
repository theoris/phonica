import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import i18n from '../i18n/config';
import { LEVEL_DEFAULTS } from '../content/levels';
import { getBuiltInLessonsByLevel } from '../content';
import {
  clearBYOKKeys,
  loadBYOKKeys,
  loadSettings,
  migrateKeyStorageMode,
  saveBYOKKeys,
  saveSettings
} from '../db/settingsStore';
import type {
  ActiveTab,
  BYOKKeys,
  CEFRLevel,
  LessonItem,
  PracticeMode,
  ScaffoldSettings,
  UserSettings
} from '../types/domain';

interface AppContextValue {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  settings: UserSettings;
  updateSettings: (patch: Partial<UserSettings>) => void;
  updateScaffolds: (patch: Partial<ScaffoldSettings>) => void;
  applyLevelDefaults: (level: CEFRLevel) => void;
  keys: BYOKKeys;
  updateKeys: (next: BYOKKeys) => void;
  wipeKeys: () => void;
  toggleSessionOnly: (sessionOnly: boolean) => void;
  sessionItems: LessonItem[];
  sessionMode: PracticeMode;
  sessionIndex: number;
  setSessionIndex: (idx: number) => void;
  startSession: (items: LessonItem[], mode: PracticeMode, startIndex?: number) => void;
  dbRevision: number;
  bumpDbRevision: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [keys, setKeys] = useState<BYOKKeys>(() => loadBYOKKeys(loadSettings().sessionOnlyKeys));
  const [activeTab, setActiveTab] = useState<ActiveTab>('learn');
  const [sessionItems, setSessionItems] = useState<LessonItem[]>(() =>
    getBuiltInLessonsByLevel(loadSettings().activeLevel)
  );
  const [sessionMode, setSessionMode] = useState<PracticeMode>(() => loadSettings().defaultMode);
  const [sessionIndex, setSessionIndex] = useState(0);
  const [dbRevision, setDbRevision] = useState(0);

  useEffect(() => {
    void i18n.changeLanguage(settings.uiLocale);
  }, [settings.uiLocale]);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next: UserSettings = {
        ...prev,
        ...patch,
        scaffolds: patch.scaffolds ? { ...prev.scaffolds, ...patch.scaffolds } : prev.scaffolds
      };
      saveSettings(next);
      return next;
    });
  }, []);

  const updateScaffolds = useCallback((patch: Partial<ScaffoldSettings>) => {
    setSettings((prev) => {
      const next: UserSettings = {
        ...prev,
        scaffolds: { ...prev.scaffolds, ...patch }
      };
      saveSettings(next);
      return next;
    });
  }, []);

  const applyLevelDefaults = useCallback((level: CEFRLevel) => {
    const cfg = LEVEL_DEFAULTS[level];
    setSettings((prev) => {
      const next: UserSettings = {
        ...prev,
        activeLevel: level,
        scaffolds: {
          ...cfg.defaultScaffolds,
          speed: cfg.defaultSpeed,
          accent: prev.scaffolds.accent
        }
      };
      saveSettings(next);
      return next;
    });
    setSessionItems(getBuiltInLessonsByLevel(level));
    setSessionIndex(0);
  }, []);

  const updateKeys = useCallback(
    (next: BYOKKeys) => {
      setKeys(next);
      saveBYOKKeys(next, settings.sessionOnlyKeys);
    },
    [settings.sessionOnlyKeys]
  );

  const wipeKeys = useCallback(() => {
    const empty: BYOKKeys = { openaiApiKey: '', azureSpeechKey: '', azureSpeechRegion: '', geminiApiKey: '' };
    setKeys(empty);
    clearBYOKKeys();
  }, []);

  const toggleSessionOnly = useCallback(
    (sessionOnly: boolean) => {
      migrateKeyStorageMode(keys, sessionOnly);
      updateSettings({ sessionOnlyKeys: sessionOnly });
    },
    [keys, updateSettings]
  );

  const startSession = useCallback((items: LessonItem[], mode: PracticeMode, startIndex = 0) => {
    setSessionItems(items);
    setSessionMode(mode);
    setSessionIndex(Math.max(0, Math.min(startIndex, Math.max(0, items.length - 1))));
    setActiveTab('practice');
  }, []);

  const bumpDbRevision = useCallback(() => setDbRevision((r) => r + 1), []);

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        settings,
        updateSettings,
        updateScaffolds,
        applyLevelDefaults,
        keys,
        updateKeys,
        wipeKeys,
        toggleSessionOnly,
        sessionItems,
        sessionMode,
        sessionIndex,
        setSessionIndex,
        startSession,
        dbRevision,
        bumpDbRevision
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
