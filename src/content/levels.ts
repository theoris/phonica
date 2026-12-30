import type { CEFRLevel, FocusTag, LevelConfig } from '../types/domain';

export const ALL_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export const ALL_FOCUS_TAGS: FocusTag[] = [
  'final-consonants',
  'linking-sounds',
  'consonant-clusters',
  'reductions',
  'stress-intonation',
  'th-sound',
  'r-l-sound',
  'v-w-sound'
];

export const LEVEL_DEFAULTS: Record<CEFRLevel, LevelConfig> = {
  A1: {
    level: 'A1',
    labelKey: 'levelA1',
    defaultSpeed: 0.85,
    defaultScaffolds: { showText: true, showIpa: true, translationMode: 'th', showTips: true }
  },
  A2: {
    level: 'A2',
    labelKey: 'levelA2',
    defaultSpeed: 0.95,
    defaultScaffolds: { showText: true, showIpa: true, translationMode: 'th', showTips: true }
  },
  B1: {
    level: 'B1',
    labelKey: 'levelB1',
    defaultSpeed: 1,
    defaultScaffolds: { showText: true, showIpa: false, translationMode: 'off', showTips: true }
  },
  B2: {
    level: 'B2',
    labelKey: 'levelB2',
    defaultSpeed: 1,
    defaultScaffolds: { showText: false, showIpa: false, translationMode: 'off', showTips: false }
  },
  C1: {
    level: 'C1',
    labelKey: 'levelC1',
    defaultSpeed: 1.05,
    defaultScaffolds: { showText: false, showIpa: false, translationMode: 'off', showTips: false }
  }
};
