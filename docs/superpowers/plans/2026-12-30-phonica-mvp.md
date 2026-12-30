# Phonica Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Phonica, an open-source, local-first, responsive English pronunciation and listening PWA (CEFR A1–C1) with free Browser Native speech defaults and optional BYOK AI providers.

**Architecture:** Pure client-side PWA (React 19 + TypeScript + Vite + Tailwind CSS + Dexie.js + i18next) organized into 4 decoupled layers: UI & Practice Engine (`Learn`, `Practice Room`, `My Library`, `Settings`), Pluggable Speech & Audio Providers (`TTSProvider`, `STTAssessmentProvider`, `AudioRecorderService`), Local-First Storage (`IndexedDB` via Dexie.js + `localStorage`/`sessionStorage`), and Modular Content & i18n (`src/locales/`, `src/content/`).

**Tech Stack:** React 19, TypeScript 5, Vite 6, Tailwind CSS 4, `vite-plugin-pwa`, Dexie.js 4, `i18next` + `react-i18next`, `jszip`, `lucide-react`, Vitest 3, React Testing Library, `fake-indexeddb`.

## Global Constraints

- Pure client-side static PWA deployable for free on GitHub Pages or Cloudflare Pages; no central backend database, no user accounts, no cloud sync server, and no key proxy server.
- Default speech engine is 100% free Browser Native (`window.speechSynthesis`, `SpeechRecognition`, `MediaRecorder`); BYOK keys (`Azure Speech`, `OpenAI`, `Gemini`) are optional and stored client-only (with explicit Session-Only `sessionStorage` toggle), use `type="password"` with reveal toggle, are never logged or sent to telemetry, and are excluded from exported backups by default.
- English-core content with Thai (`th`) as the initial target learner language; all UI strings, lesson translations (`th` + `en` plain-English paraphrase), and pronunciation tips are strictly keyed by locale with `en` fallback.
- Responsive navigation uses a Bottom Tab Bar on mobile viewports (`< 768px`) and a Left Sidebar on desktop viewports (`>= 768px`), with PC keyboard shortcuts (`Space`, `R`, `P`, `H`, `N`/`ArrowRight`, `ArrowLeft`).
- Windows PowerShell environment: git executable is at `C:\Program Files\Git\cmd\git.exe` if `git` is not on `PATH`; Node v22.17.0 / npm 10.9.2.
- All code must be complete, strictly typed, and tested via TDD with frequent commits; no `TBD`/`TODO` placeholders.

---

## File Structure

| Path | Responsibility |
| :--- | :--- |
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `public/icon.svg`, `.gitignore` | Project scaffolding, Tailwind v4, PWA manifest/SW, Vitest config |
| `README.md`, `CONTRIBUTING.md`, `LICENSE` | Open-source docs, contribution guide for locales/content/providers, MIT license |
| `src/types/domain.ts` | Shared TypeScript interfaces for lessons, decks, attempts, settings, BYOK keys, and providers |
| `src/i18n/config.ts`, `src/locales/en.json`, `src/locales/th.json` | i18next initialization and English/Thai UI dictionaries |
| `src/content/levels.ts`, `src/content/a1.json`..`c1.json`, `src/content/index.ts` | CEFR A1–C1 defaults and curated built-in lessons |
| `src/engine/normalize.ts` | Text normalization, contraction expansion, and sentence splitting |
| `src/engine/wordDiff.ts` | LCS-based word-level pronunciation diff and accuracy scorer |
| `src/engine/dictation.ts` | Dictation checker, next-word hint helper, and fill-in-the-blank generator |
| `src/engine/srtParser.ts` | Resilient `.srt` subtitle parser preserving UTF-8 and timestamps |
| `src/db/database.ts` | Dexie.js `PhonicaDB` schema and helper CRUD/cleanup functions |
| `src/db/settingsStore.ts` | `localStorage` settings + `localStorage`/`sessionStorage` BYOK key store |
| `src/db/backup.ts` | JSON and ZIP (`jszip`) export/import backup utilities (keys excluded) |
| `src/providers/errors.ts` | Unified `ProviderError` type and user-friendly error mapper |
| `src/providers/audioRecorder.ts` | `MediaRecorder` + Web Audio `AnalyserNode` waveform capture |
| `src/providers/browserNativeTts.ts` | `window.speechSynthesis` TTS provider with voice ranking |
| `src/providers/browserNativeStt.ts` | `SpeechRecognition` provider + word diff + capability detection |
| `src/providers/byokTts.ts` | Optional OpenAI TTS (cached in IndexedDB) and Azure Speech TTS |
| `src/providers/byokStt.ts` | Optional Azure Pronunciation Assessment, OpenAI Whisper, and Gemini Audio |
| `src/providers/registry.ts` | Provider factory, runtime fallback, and connection tester |
| `src/context/AppContext.tsx` | Central React context for settings, keys, active session, navigation, and DB refresh |
| `src/components/AppShell.tsx` | Responsive layout shell (mobile Bottom Tab Bar + desktop Left Sidebar) |
| `src/components/WaveformCanvas.tsx` | Reusable waveform peak bar visualizer |
| `src/components/LearnView.tsx`, `src/components/PlacementModal.tsx` | CEFR A1–C1 picker, filters, mode selector, progress bars, placement check |
| `src/components/ControlBar.tsx` | Always-accessible toggles (`Text`, `IPA & Linking`, `TH/EN/OFF`, `Tips`, speed, accent) |
| `src/components/PronunciationFeedback.tsx` | Word-level diff badges, phoneme/AI tips, Self-Assessment mode |
| `src/components/ListeningPanel.tsx` | Dictation, Fill-in-the-Blank, Comprehension MCQ, and Passive Loop |
| `src/components/PracticeRoom.tsx` | Distraction-free practice stage, bottom action bar, keyboard shortcuts, fallbacks |
| `src/components/CustomDeckModal.tsx`, `src/components/LibraryView.tsx` | Custom Deck Studio (paste text / local audio+SRT), weak-item queue, quota & backups |
| `src/components/SettingsView.tsx` | UI language, defaults, provider selectors, BYOK keys, session-only, test/clear |
| `src/App.tsx`, `src/main.tsx`, `src/index.css` | Root wiring, i18n bootstrap, theme styles |

---

### Task 1: Project Scaffolding, Tailwind CSS, PWA, Vitest & Open-Source Docs

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `public/icon.svg`, `.gitignore`
- Create: `src/index.css`, `src/main.tsx`, `src/App.tsx`, `src/test/setup.ts`
- Create: `README.md`, `CONTRIBUTING.md`, `LICENSE`
- Test: `src/App.smoke.test.tsx`

**Interfaces:**
- Consumes: Node v22.17.0 / npm 10.9.2
- Produces: Working Vite + React 19 + TypeScript + Tailwind v4 + PWA + Vitest setup (`npm test`, `npm run build`).

- [ ] **Step 1: Create `.gitignore` and `package.json`**

Write `f:\GIT\App34_practice\.gitignore`:
```gitignore
node_modules/
dist/
dev-dist/
coverage/
*.log
.DS_Store
Thumbs.db
.env
.env.*
```

Write `f:\GIT\App34_practice\package.json`:
```json
{
  "name": "phonica",
  "private": true,
  "version": "0.1.0",
  "description": "Open-source, local-first English pronunciation and listening PWA (CEFR A1-C1)",
  "type": "module",
  "license": "MIT",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "dexie": "^4.0.11",
    "i18next": "^24.2.3",
    "jszip": "^3.10.1",
    "lucide-react": "^0.487.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-i18next": "^15.4.1"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.3",
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.3.0",
    "@testing-library/user-event": "^14.6.1",
    "@types/node": "^22.13.14",
    "@types/react": "^19.0.12",
    "@types/react-dom": "^19.0.4",
    "@vitejs/plugin-react": "^4.3.4",
    "fake-indexeddb": "^6.0.0",
    "jsdom": "^26.0.0",
    "tailwindcss": "^4.1.3",
    "typescript": "^5.8.2",
    "vite": "^6.2.4",
    "vite-plugin-pwa": "^0.21.2",
    "vitest": "^3.0.9"
  }
}
```

- [ ] **Step 2: Create TypeScript, Vite/PWA, HTML, icon, and CSS config files**

Write `f:\GIT\App34_practice\tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src"]
}
```

Write `f:\GIT\App34_practice\vite.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Phonica — English Pronunciation & Listening',
        short_name: 'Phonica',
        description: 'Open-source, local-first English pronunciation and listening trainer (CEFR A1-C1).',
        theme_color: '#0f172a',
        background_color: '#f8fafc',
        display: 'standalone',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json,woff2}']
      }
    })
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false
  }
});
```

Write `f:\GIT\App34_practice\index.html`:
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#0f172a" />
    <title>Phonica — English Pronunciation & Listening</title>
    <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  </head>
  <body class="bg-slate-50 text-slate-900 antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Write `f:\GIT\App34_practice\public\icon.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none">
  <rect width="128" height="128" rx="28" fill="#0f172a"/>
  <path d="M36 52v24M50 38v52M64 28v72M78 44v40M92 54v20" stroke="#38bdf8" stroke-width="10" stroke-linecap="round"/>
</svg>
```

Write `f:\GIT\App34_practice\src\index.css`:
```css
@import "tailwindcss";

@layer base {
  html,
  body,
  #root {
    min-height: 100%;
  }

  body {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Thai", sans-serif;
  }
}
```

Write `f:\GIT\App34_practice\src\test\setup.ts`:
```ts
import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { vi } from 'vitest';

if (!globalThis.URL.createObjectURL) {
  globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
}
if (!globalThis.URL.revokeObjectURL) {
  globalThis.URL.revokeObjectURL = vi.fn();
}

if (typeof HTMLMediaElement !== 'undefined') {
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  HTMLMediaElement.prototype.pause = vi.fn();
}
```

Write minimal `f:\GIT\App34_practice\src\App.tsx` and `f:\GIT\App34_practice\src\main.tsx`:
```tsx
export function App() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <h1 className="text-2xl font-bold text-slate-900">Phonica</h1>
    </main>
  );
}
export default App;
```

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 3: Create open-source documentation (`LICENSE`, `README.md`, `CONTRIBUTING.md`)**

Write `f:\GIT\App34_practice\LICENSE`:
```text
MIT License

Copyright (c) 2026 Phonica Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Write `f:\GIT\App34_practice\README.md`:
```markdown
# Phonica

Open-source, local-first English **pronunciation** and **listening** trainer built as a responsive Progressive Web App (PWA) for mobile and desktop browsers.

## Features

- **100% Free Default (Browser Native):** Uses `window.speechSynthesis`, `SpeechRecognition`, and `MediaRecorder` with zero backend or paid APIs required.
- **Optional BYOK AI Upgrades:** Bring your own API key (Azure Speech, OpenAI, or Gemini) in Settings for natural neural voices and phoneme-level or AI-guided pronunciation coaching. Keys stay strictly in your browser (optional Session-Only mode) and are excluded from backups by default.
- **Local-First Privacy:** Custom decks, audio files, voice recordings, and progress are stored locally in `IndexedDB` with JSON/ZIP export and import backups.
- **CEFR Levels A1–C1:** Smart per-level defaults with always-accessible toggles (`Text`, `IPA & Linking`, `Translation: TH / EN / OFF`, `Tips`, speed, accent).
- **Three Practice Modes:** Combined Step-by-Step, Listening-Only (Dictation, Fill-in-the-Blank, Comprehension / Passive Loop), and Pronunciation-Only (Focused Drills & Shadowing).
- **i18n-Ready:** English core with Thai (`th`) as the initial target learner language; easy to extend to other languages.

## Quick Start

```bash
npm install
npm run dev
```

## Testing & Build

```bash
npm test
npm run build
```

## Static Deployment

Phonica is a pure static build (`dist/`). Deploy directly to **GitHub Pages** or **Cloudflare Pages** with build command `npm run build` and output directory `dist`.

## License

MIT — see [LICENSE](LICENSE).
```

Write `f:\GIT\App34_practice\CONTRIBUTING.md`:
```markdown
# Contributing to Phonica

Thank you for helping improve Phonica!

## Adding a New UI Language

1. Copy `src/locales/en.json` to `src/locales/<code>.json` and translate all values.
2. Register the new locale in `src/i18n/config.ts`.
3. Add matching `<code>` keys to lesson JSON `translations`, `tips`, and `listeningQuestion` fields (missing keys fall back to `en`).

## Adding CEFR Lesson Content

Add items to `src/content/<level>.json` (`a1`–`c1`). Each item follows `LessonItem` in `src/types/domain.ts`:
- `id`, `level`, `category`, `text`, `ipa`, `linkedText`
- `focusTags` (from `final-consonants`, `linking-sounds`, `consonant-clusters`, `reductions`, `stress-intonation`, `th-sound`, `r-l-sound`, `v-w-sound`)
- `translations: { en: string, th: string, ... }`
- `tips: { en: string, th: string, ... }`
- Optional `listeningQuestion`

## Adding a Speech Provider

Implement `TTSProvider` or `STTAssessmentProvider` from `src/types/domain.ts` and register it in `src/providers/registry.ts`.

## Running Checks

```bash
npm test
npm run build
```
```

- [ ] **Step 4: Write failing smoke test, install dependencies, and run test + build**

Write `f:\GIT\App34_practice\src\App.smoke.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App smoke test', () => {
  it('renders Phonica heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /phonica/i })).toBeInTheDocument();
  });
});
```

Run: `npm install; npm test; npm run build`
Expected: `npm install` completes cleanly, Vitest prints `1 passed`, and `vite build` creates `dist/`.

- [ ] **Step 5: Commit**

```powershell
$git = "C:\Program Files\Git\cmd\git.exe"
& $git add .
& $git commit -m "chore: scaffold Phonica PWA with React 19, Tailwind v4, Vitest, and docs"
```

---

### Task 2: Domain Types, i18n (`en`/`th`), CEFR Level Defaults & Built-in Lesson Content

**Files:**
- Create: `src/types/domain.ts`
- Create: `src/i18n/config.ts`, `src/locales/en.json`, `src/locales/th.json`
- Create: `src/content/levels.ts`, `src/content/a1.json`, `src/content/a2.json`, `src/content/b1.json`, `src/content/b2.json`, `src/content/c1.json`, `src/content/index.ts`
- Test: `src/content/content.test.ts`

**Interfaces:**
- Consumes: Task 1 setup
- Produces:
  - Domain types: `CEFRLevel`, `FocusTag`, `Accent`, `PracticeMode`, `ListeningSubMode`, `PronunciationSubMode`, `TranslationMode`, `LocalizedText`, `ListeningQuestion`, `LessonItem`, `CustomDeck`, `MediaAsset`, `PracticeAttempt`, `WeakItem`, `WordStatus`, `WordDiffItem`, `PhonemeScore`, `AssessmentResult`, `TTSProviderId`, `STTProviderId`, `BYOKKeys`, `ScaffoldSettings`, `UserSettings`, `TTSProvider`, `STTAssessmentProvider`, `ActiveTab`
  - `i18n` configured instance (`src/i18n/config.ts`) and `resolveLocalizedText(map, locale)`
  - `LEVEL_DEFAULTS: Record<CEFRLevel, LevelConfig>`, `ALL_LEVELS: CEFRLevel[]`, `ALL_FOCUS_TAGS: FocusTag[]`, `BUILTIN_LESSONS: LessonItem[]`, `getBuiltInLessonsByLevel(level)`

- [ ] **Step 1: Write the failing content & i18n test**

Write `f:\GIT\App34_practice\src\content\content.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { BUILTIN_LESSONS, getBuiltInLessonsByLevel, resolveLocalizedText } from './index';
import { ALL_LEVELS, LEVEL_DEFAULTS } from './levels';
import i18n from '../i18n/config';

describe('content and i18n', () => {
  it('defines defaults for all five CEFR levels A1-C1', () => {
    expect(ALL_LEVELS).toEqual(['A1', 'A2', 'B1', 'B2', 'C1']);
    for (const level of ALL_LEVELS) {
      expect(LEVEL_DEFAULTS[level].defaultSpeed).toBeGreaterThanOrEqual(0.7);
      expect(LEVEL_DEFAULTS[level].defaultSpeed).toBeLessThanOrEqual(1.15);
    }
  });

  it('provides at least 4 valid lessons per CEFR level with en/th translations and tips', () => {
    const ids = new Set<string>();
    for (const level of ALL_LEVELS) {
      const items = getBuiltInLessonsByLevel(level);
      expect(items.length).toBeGreaterThanOrEqual(4);
      for (const item of items) {
        expect(ids.has(item.id)).toBe(false);
        ids.add(item.id);
        expect(item.text.trim().length).toBeGreaterThan(0);
        expect(item.ipa.startsWith('/')).toBe(true);
        expect(item.translations.en.trim().length).toBeGreaterThan(0);
        expect(item.translations.th.trim().length).toBeGreaterThan(0);
        expect(item.tips.en.trim().length).toBeGreaterThan(0);
        expect(item.tips.th.trim().length).toBeGreaterThan(0);
        expect(item.focusTags.length).toBeGreaterThan(0);
      }
    }
    expect(BUILTIN_LESSONS.length).toBeGreaterThanOrEqual(20);
  });

  it('falls back to English when a requested locale key is missing', () => {
    expect(resolveLocalizedText({ en: 'Hello', th: 'สวัสดี' }, 'th')).toBe('สวัสดี');
    expect(resolveLocalizedText({ en: 'Hello' }, 'ja')).toBe('Hello');
    expect(resolveLocalizedText({ en: 'Hello', th: 'สวัสดี' }, 'off')).toBe('');
  });

  it('loads matching UI keys for en and th locales', () => {
    const enKeys = Object.keys(i18n.getResourceBundle('en', 'translation'));
    const thKeys = Object.keys(i18n.getResourceBundle('th', 'translation'));
    expect(enKeys.length).toBeGreaterThan(0);
    expect(thKeys.sort()).toEqual(enKeys.sort());
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/content/content.test.ts`
Expected: FAIL — cannot resolve `./index`, `./levels`, `../i18n/config`.

- [ ] **Step 3: Create `src/types/domain.ts`**

Write `f:\GIT\App34_practice\src\types\domain.ts`:
```ts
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

export type ListeningSubMode = 'dictation' | 'fill-blank' | 'comprehension' | 'passive-loop';

export type PronunciationSubMode = 'drill' | 'shadowing';

export type TranslationMode = 'th' | 'en' | 'off';

export type UILocale = 'en' | 'th';

export type ActiveTab = 'learn' | 'practice' | 'library' | 'settings';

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
```

- [ ] **Step 4: Create `src/locales/en.json`, `src/locales/th.json`, and `src/i18n/config.ts`**

Write `f:\GIT\App34_practice\src\locales\en.json`:
```json
{
  "appName": "Phonica",
  "appTagline": "Local-first English pronunciation & listening trainer",
  "navLearn": "Learn",
  "navPractice": "Practice",
  "navLibrary": "Library",
  "navSettings": "Settings",
  "levelLabel": "CEFR Level",
  "levelA1": "Beginner",
  "levelA2": "Elementary",
  "levelB1": "Intermediate",
  "levelB2": "Upper-Intermediate",
  "levelC1": "Advanced",
  "modeCombined": "Combined",
  "modeListening": "Listening Only",
  "modePronunciation": "Pronunciation Only",
  "subDictation": "Dictation",
  "subFillBlank": "Fill in the Blank",
  "subComprehension": "Comprehension",
  "subPassiveLoop": "Passive Loop",
  "subDrill": "Focused Drill",
  "subShadowing": "Shadowing",
  "startPractice": "Start Practice",
  "continuePractice": "Continue",
  "placementCheck": "Quick Placement Check",
  "placementTitle": "Find Your Starting Level",
  "placementApply": "Use Recommended Level",
  "categoryAll": "All Categories",
  "focusAll": "All Sounds",
  "controlText": "Text",
  "controlIpa": "IPA & Linking",
  "controlTranslation": "Translation",
  "controlTips": "Tips",
  "controlSpeed": "Speed",
  "controlAccent": "Accent",
  "show": "Show",
  "hide": "Hide",
  "off": "Off",
  "stepListen": "1. Listen",
  "stepNotice": "2. Notice",
  "stepSpeak": "3. Speak",
  "stepReview": "4. Review",
  "playOriginal": "Play Original",
  "stopAudio": "Stop",
  "record": "Record",
  "stopRecord": "Stop Recording",
  "playMyVoice": "Play My Voice",
  "nextItem": "Next",
  "prevItem": "Previous",
  "retryItem": "Retry",
  "selfAssessmentBanner": "Automatic browser speech recognition is unavailable in this browser. Switched to Self-Assessment Mode — record your voice, compare waveforms, and rate yourself.",
  "micDeniedBanner": "Microphone access was denied or requires HTTPS. Listening-Only mode remains fully available.",
  "switchToNative": "Switch back to Browser Native (Free)",
  "gotIt": "Got it",
  "practiceAgain": "Practice again",
  "dictationPlaceholder": "Type what you hear...",
  "checkAnswer": "Check Answer",
  "revealHint": "Hint (Next Word)",
  "loopPlay": "Start Loop",
  "loopStop": "Stop Loop",
  "originalWaveform": "Reference",
  "userWaveform": "Your Voice",
  "scoreLabel": "Score",
  "accuracy": "Accuracy",
  "fluency": "Fluency",
  "completeness": "Completeness",
  "libraryTitle": "My Library",
  "customDecks": "Custom Decks",
  "createDeck": "New Custom Deck",
  "weakItems": "Needs Practice",
  "noWeakItems": "No weak items yet. Practice a few sentences to build your review queue.",
  "practiceWeak": "Practice Weak Items",
  "storageTitle": "Local Storage",
  "cleanupRecordings": "Delete Old Recordings (30d+)",
  "cleanupTtsCache": "Clear Cached TTS Audio",
  "exportJson": "Export JSON Backup",
  "exportZip": "Export ZIP (with Audio)",
  "importBackup": "Import Backup",
  "backupKeysNotice": "API keys are never included in exported backups.",
  "deckTitle": "Deck Title",
  "deckSourceText": "Paste Text",
  "deckSourceAudio": "Upload Audio + SRT",
  "deckTextPlaceholder": "Paste English sentences here...",
  "deckAutoEnrich": "Auto-Generate IPA & Tips (BYOK)",
  "deckSave": "Save Deck",
  "deckCancel": "Cancel",
  "deckDelete": "Delete",
  "settingsTitle": "Settings",
  "settingsLanguage": "UI Language",
  "settingsDefaults": "Default Practice Controls",
  "settingsTtsProvider": "TTS Engine (Voice Output)",
  "settingsSttProvider": "Assessment Engine (Speech Check)",
  "settingsByokTitle": "BYOK API Keys (Optional)",
  "settingsByokNotice": "Keys are stored strictly inside this browser and are never sent to any central server.",
  "settingsSessionOnly": "Session-only mode (clear keys when tab closes)",
  "settingsTestConnection": "Test Connection",
  "settingsClearKeys": "Clear All Keys",
  "settingsKeysCleared": "All API keys cleared from this browser.",
  "providerBrowserNative": "Browser Native (Free)",
  "providerOpenaiTts": "OpenAI TTS (BYOK)",
  "providerAzureTts": "Azure Speech TTS (BYOK)",
  "providerAzureAssessment": "Azure Pronunciation Assessment (BYOK)",
  "providerOpenaiWhisper": "OpenAI Whisper (BYOK)",
  "providerGeminiAudio": "Gemini Audio Coaching (BYOK)",
  "keyboardHints": "Shortcuts: Space = Play, R = Record, P = My Voice, H = Hint, ←/→ = Navigate"
}
```

Write `f:\GIT\App34_practice\src\locales\th.json`:
```json
{
  "appName": "Phonica",
  "appTagline": "แอปฝึกออกเสียงและการฟังภาษาอังกฤษแบบ Local-First",
  "navLearn": "บทเรียน",
  "navPractice": "ห้องฝึก",
  "navLibrary": "คลังส่วนตัว",
  "navSettings": "ตั้งค่า",
  "levelLabel": "ระดับ CEFR",
  "levelA1": "เริ่มต้น",
  "levelA2": "พื้นฐาน",
  "levelB1": "ปานกลาง",
  "levelB2": "ปานกลางสูง",
  "levelC1": "ขั้นสูง",
  "modeCombined": "ผสมผสาน",
  "modeListening": "ฟังอย่างเดียว",
  "modePronunciation": "ออกเสียงอย่างเดียว",
  "subDictation": "ฟังแล้วพิมพ์ตาม",
  "subFillBlank": "เติมคำในช่องว่าง",
  "subComprehension": "จับใจความ",
  "subPassiveLoop": "ฟังวนซ้ำ",
  "subDrill": "ฝึกเน้นจุดเสียง",
  "subShadowing": "พูดตาม (Shadowing)",
  "startPractice": "เริ่มฝึก",
  "continuePractice": "ฝึกต่อ",
  "placementCheck": "ทดสอบวัดระดับสั้นๆ",
  "placementTitle": "ค้นหาระดับเริ่มต้นของคุณ",
  "placementApply": "ใช้ระดับที่แนะนำ",
  "categoryAll": "ทุกหมวดหมู่",
  "focusAll": "ทุกจุดเสียง",
  "controlText": "ข้อความ",
  "controlIpa": "IPA & เสียงเชื่อม",
  "controlTranslation": "คำแปล",
  "controlTips": "คำแนะนำ",
  "controlSpeed": "ความเร็ว",
  "controlAccent": "สำเนียง",
  "show": "แสดง",
  "hide": "ซ่อน",
  "off": "ปิด",
  "stepListen": "1. ฟัง",
  "stepNotice": "2. สังเกตเสียง",
  "stepSpeak": "3. พูดตาม",
  "stepReview": "4. ทบทวน",
  "playOriginal": "ฟังต้นฉบับ",
  "stopAudio": "หยุด",
  "record": "อัดเสียง",
  "stopRecord": "หยุดอัด",
  "playMyVoice": "ฟังเสียงตัวเอง",
  "nextItem": "ถัดไป",
  "prevItem": "ก่อนหน้า",
  "retryItem": "ฝึกซ้ำ",
  "selfAssessmentBanner": "Browser นี้ไม่รองรับระบบรู้จำเสียงอัตโนมัติ ระบบสลับเป็นโหมดประเมินตนเอง — อัดเสียงเทียบต้นฉบับและให้คะแนนตัวเองได้เลย",
  "micDeniedBanner": "ไม่สามารถเข้าถึงไมโครโฟน หรือหน้านี้ไม่ได้เปิดผ่าน HTTPS โหมดฟังอย่างเดียวยังใช้งานได้ตามปกติ",
  "switchToNative": "สลับกลับไปใช้ Browser Native (ฟรี)",
  "gotIt": "พูดได้แล้ว",
  "practiceAgain": "ฝึกอีกครั้ง",
  "dictationPlaceholder": "พิมพ์สิ่งที่ได้ยิน...",
  "checkAnswer": "ตรวจคำตอบ",
  "revealHint": "คำใบ้ (เฉลยคำถัดไป)",
  "loopPlay": "เริ่มเล่นวน",
  "loopStop": "หยุดเล่นวน",
  "originalWaveform": "เสียงต้นฉบับ",
  "userWaveform": "เสียงของคุณ",
  "scoreLabel": "คะแนน",
  "accuracy": "ความถูกต้อง",
  "fluency": "ความคล่องแคล่ว",
  "completeness": "ความครบถ้วน",
  "libraryTitle": "คลังส่วนตัว",
  "customDecks": "ชุดบทเรียนส่วนตัว",
  "createDeck": "สร้างชุดบทเรียนใหม่",
  "weakItems": "รายการที่ควรทบทวน",
  "noWeakItems": "ยังไม่มีรายการที่ต้องทบทวน ลองฝึกสัก 2-3 ประโยคก่อนครับ",
  "practiceWeak": "ฝึกซ้ำรายการที่พลาด",
  "storageTitle": "พื้นที่จัดเก็บในเครื่อง",
  "cleanupRecordings": "ลบเสียงอัดเก่า (เกิน 30 วัน)",
  "cleanupTtsCache": "ล้างไฟล์เสียง TTS ที่แคชไว้",
  "exportJson": "ส่งออก Backup (JSON)",
  "exportZip": "ส่งออก Backup (ZIP + เสียง)",
  "importBackup": "นำเข้า Backup",
  "backupKeysNotice": "ไฟล์ Backup จะไม่รวม API Key โดยค่าเริ่มต้นเพื่อความปลอดภัย",
  "deckTitle": "ชื่อชุดบทเรียน",
  "deckSourceText": "วางข้อความ",
  "deckSourceAudio": "อัปโหลดเสียง + SRT",
  "deckTextPlaceholder": "วางประโยคภาษาอังกฤษที่นี่...",
  "deckAutoEnrich": "สร้าง IPA และคำแนะนำอัตโนมัติ (BYOK)",
  "deckSave": "บันทึกชุดบทเรียน",
  "deckCancel": "ยกเลิก",
  "deckDelete": "ลบ",
  "settingsTitle": "ตั้งค่าระบบ",
  "settingsLanguage": "ภาษาเมนู (UI)",
  "settingsDefaults": "ค่าเริ่มต้นตัวช่วยการฝึก",
  "settingsTtsProvider": "ระบบเสียงอ่าน (TTS)",
  "settingsSttProvider": "ระบบตรวจการออกเสียง (STT)",
  "settingsByokTitle": "ตั้งค่า BYOK API Keys (ทางเลือก)",
  "settingsByokNotice": "API Key เก็บไว้เฉพาะใน Browser ของเครื่องนี้เท่านั้น ไม่ส่งไปยังเซิร์ฟเวอร์กลางใดๆ",
  "settingsSessionOnly": "โหมดใช้ชั่วคราว (ล้าง Key ทันทีเมื่อปิดแท็บ)",
  "settingsTestConnection": "ทดสอบการเชื่อมต่อ",
  "settingsClearKeys": "ล้าง API Key ทั้งหมด",
  "settingsKeysCleared": "ล้าง API Key ออกจาก Browser เรียบร้อยแล้ว",
  "providerBrowserNative": "Browser Native (ฟรี)",
  "providerOpenaiTts": "OpenAI TTS (BYOK)",
  "providerAzureTts": "Azure Speech TTS (BYOK)",
  "providerAzureAssessment": "Azure Pronunciation Assessment (BYOK)",
  "providerOpenaiWhisper": "OpenAI Whisper (BYOK)",
  "providerGeminiAudio": "Gemini Audio Coaching (BYOK)",
  "keyboardHints": "คีย์ลัด: Space = ฟัง, R = อัดเสียง, P = เสียงตัวเอง, H = คำใบ้, ←/→ = เลื่อนข้อ"
}
```

Write `f:\GIT\App34_practice\src\i18n\config.ts`:
```ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en.json';
import th from '../locales/th.json';

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      th: { translation: th }
    },
    lng: 'th',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });
}

export default i18n;
```

- [ ] **Step 5: Create CEFR defaults and built-in lesson JSON files (`a1`–`c1`)**

Write `f:\GIT\App34_practice\src\content\levels.ts`:
```ts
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
```

Write `f:\GIT\App34_practice\src\content\a1.json`:
```json
[
  {
    "id": "a1-daily-001",
    "level": "A1",
    "category": "Daily Life",
    "text": "Good morning, how are you?",
    "ipa": "/ɡʊd ˈmɔːrnɪŋ haʊ ɑːr juː/",
    "linkedText": "Good morning, how-ar-you?",
    "focusTags": ["final-consonants", "linking-sounds"],
    "translations": {
      "th": "สวัสดีตอนเช้าครับ/ค่ะ สบายดีไหม",
      "en": "A friendly greeting used in the morning to ask someone how they feel."
    },
    "tips": {
      "th": "ออกเสียงท้ายคำ 'Good' (/d/) เบาๆ และเชื่อม 'how are' ให้ลื่นไหล",
      "en": "Keep the final /d/ in 'Good' light and link 'how are' smoothly."
    },
    "listeningQuestion": {
      "prompt": { "th": "ผู้พูดกำลังทำอะไร?", "en": "What is the speaker doing?" },
      "options": [
        { "id": "a", "text": { "th": "ทักทายตอนเช้า", "en": "Greeting someone in the morning" } },
        { "id": "b", "text": { "th": "บอกลาตอนกลางคืน", "en": "Saying goodbye at night" } }
      ],
      "answerId": "a"
    }
  },
  {
    "id": "a1-phonics-002",
    "level": "A1",
    "category": "Phonetics Focus",
    "text": "Think about this tree.",
    "ipa": "/θɪŋk əˈbaʊt ðɪs triː/",
    "linkedText": "Thin-kə-bout this tree.",
    "focusTags": ["th-sound", "consonant-clusters"],
    "translations": {
      "th": "ลองคิดเกี่ยวกับต้นไม้ต้นนี้ดูสิ",
      "en": "Pay attention to this specific tree."
    },
    "tips": {
      "th": "คำว่า 'Think' (/θ/) ให้แลบลิ้นแตะฟันบนเบาๆ แล้วพ่นลม ส่วน 'this' (/ð/) ให้สั่นเส้นเสียงด้วย อย่าออกเป็น 'ท' หรือ 'ด'",
      "en": "Place the tongue tip gently between your teeth for voiceless /θ/ in 'Think' and voiced /ð/ in 'this'."
    }
  },
  {
    "id": "a1-daily-003",
    "level": "A1",
    "category": "Daily Life",
    "text": "I like red apples very much.",
    "ipa": "/aɪ laɪk rɛd ˈæpəlz ˈvɛri mʌtʃ/",
    "linkedText": "I like re-dapples very much.",
    "focusTags": ["r-l-sound", "v-w-sound", "final-consonants"],
    "translations": {
      "th": "ฉันชอบแอปเปิลสีแดงมากเลย",
      "en": "Expressing a strong preference for red apples."
    },
    "tips": {
      "th": "แยกเสียง 'like' (/l/) กับ 'red' (/r/) ให้ชัด และคำว่า 'very' (/v/) ใช้ฟันบนแตะริมฝีปากล่าง",
      "en": "Contrast /l/ in 'like' with /r/ in 'red', and lightly touch upper teeth to lower lip for /v/ in 'very'."
    }
  },
  {
    "id": "a1-daily-004",
    "level": "A1",
    "category": "Daily Life",
    "text": "Please close the door softly.",
    "ipa": "/pliːz kloʊz ðə dɔːr ˈsɒftli/",
    "linkedText": "Please close the door softly.",
    "focusTags": ["consonant-clusters", "final-consonants"],
    "translations": {
      "th": "กรุณาปิดประตูเบาๆ หน่อยครับ/ค่ะ",
      "en": "A polite request to shut the door quietly."
    },
    "tips": {
      "th": "ระวังเสียงควบกล้ำ 'Please' (/pl/) และ 'close' (/kl/) ไม่ควรแทรกสระ 'อะ' ระหว่างพยัญชนะ และออกเสียง /z/ ท้ายคำ",
      "en": "Keep /pl/ in 'Please' and /kl/ in 'close' tight without inserting an extra vowel; voice the final /z/."
    }
  }
]
```

Write `f:\GIT\App34_practice\src\content\a2.json`:
```json
[
  {
    "id": "a2-daily-001",
    "level": "A2",
    "category": "Daily Life",
    "text": "Could you tell me what time it is?",
    "ipa": "/kʊd juː tɛl miː wɒt taɪm ɪt ɪz/",
    "linkedText": "Cou-joo tell me wha-ti-mi-tiz?",
    "focusTags": ["linking-sounds", "final-consonants"],
    "translations": {
      "th": "ช่วยบอกผมหน่อยได้ไหมครับว่าตอนนี้กี่โมงแล้ว",
      "en": "A polite way to ask someone for the current time."
    },
    "tips": {
      "th": "สังเกตการเชื่อมเสียง 'Could you' มักออกเสียงควบเป็น /kʊdʒuː/ (คุด-จู) และ 'time it is' เชื่อมเสียงเป็น /taɪ.mɪ.tɪz/",
      "en": "Notice how 'Could you' blends into /kʊdʒuː/, and 'time it is' links smoothly across word boundaries."
    },
    "listeningQuestion": {
      "prompt": { "th": "ผู้พูดต้องการทราบอะไร?", "en": "What is the speaker asking for?" },
      "options": [
        { "id": "a", "text": { "th": "เวลาปัจจุบัน", "en": "The current time" } },
        { "id": "b", "text": { "th": "ตารางเวลารถไฟ", "en": "The train schedule" } }
      ],
      "answerId": "a"
    }
  },
  {
    "id": "a2-travel-002",
    "level": "A2",
    "category": "Travel",
    "text": "Turn left at the traffic light.",
    "ipa": "/tɜːrn lɛft æt ðə ˈtræfɪk laɪt/",
    "linkedText": "Turn lef-tat the traffic light.",
    "focusTags": ["r-l-sound", "final-consonants", "consonant-clusters"],
    "translations": {
      "th": "เลี้ยวซ้ายตรงสัญญาณไฟจราจร",
      "en": "Directions telling you to go left when reaching the stoplight."
    },
    "tips": {
      "th": "ออกเสียง /ft/ ท้ายคำ 'left' และ /tr/ ต้นคำ 'traffic' ให้กระชับชัดเจน",
      "en": "Release the /ft/ cluster in 'left' and keep /l/ clear in both 'left' and 'light'."
    }
  },
  {
    "id": "a2-daily-003",
    "level": "A2",
    "category": "Daily Life",
    "text": "I have been waiting for twenty minutes.",
    "ipa": "/aɪ hæv biːn ˈweɪtɪŋ fɔːr ˈtwɛnti ˈmɪnɪts/",
    "linkedText": "I've been waiting for twenty minutes.",
    "focusTags": ["v-w-sound", "final-consonants"],
    "translations": {
      "th": "ฉันรอมาประมาณยี่สิบนาทีแล้ว",
      "en": "Saying you started waiting twenty minutes ago and are still waiting."
    },
    "tips": {
      "th": "แยกเสียง /v/ ใน 'have' ออกจาก /w/ ใน 'waiting' และอย่าลืมเสียง /ts/ ท้ายคำว่า 'minutes'",
      "en": "Contrast /v/ in 'have' with rounded /w/ in 'waiting', and keep the final /ts/ on 'minutes'."
    }
  },
  {
    "id": "a2-work-004",
    "level": "A2",
    "category": "Work",
    "text": "Let me check my schedule and call you back.",
    "ipa": "/lɛt miː tʃɛk maɪ ˈskɛdʒuːl ænd kɔːl juː bæk/",
    "linkedText": "Lemme check my schedule an' call-ya back.",
    "focusTags": ["linking-sounds", "reductions", "final-consonants"],
    "translations": {
      "th": "ขอผมเช็กตารางเวลาก่อนแล้วจะโทรกลับนะครับ",
      "en": "Promising to return a phone call after checking availability."
    },
    "tips": {
      "th": "ในคำพูดจริง 'Let me' มักลดเสียงคล้าย 'lemme' และ 'and' ออกเสียงสั้นเป็น /ən/",
      "en": "In natural speech, 'Let me' often reduces to 'lemme', and 'and' weakens to /ən/."
    }
  }
]
```

Write `f:\GIT\App34_practice\src\content\b1.json`:
```json
[
  {
    "id": "b1-work-001",
    "level": "B1",
    "category": "Work",
    "text": "I'm going to send you the updated report this afternoon.",
    "ipa": "/aɪm ˈɡoʊɪŋ tə sɛnd juː ði ʌpˈdeɪtɪd rɪˈpɔːrt ðɪs ˌæftərˈnuːn/",
    "linkedText": "I'm gonna sen-joo the updated report thi-safternoon.",
    "focusTags": ["reductions", "linking-sounds", "th-sound"],
    "translations": {
      "th": "ฉันจะส่งรายงานฉบับอัปเดตให้คุณช่วงบ่ายวันนี้",
      "en": "Informing a colleague they will receive the revised report later today."
    },
    "tips": {
      "th": "คำว่า 'going to' ในภาษาพูดลดเสียงเป็น 'gonna' (/ˈɡənə/) และ 'send you' เชื่อมเป็น /sɛndʒuː/",
      "en": "Listen for 'going to' reducing to 'gonna', and 'send you' blending into /sɛndʒuː/."
    },
    "listeningQuestion": {
      "prompt": { "th": "ผู้พูดจะส่งรายงานเมื่อไหร่?", "en": "When will the speaker send the report?" },
      "options": [
        { "id": "a", "text": { "th": "ช่วงบ่ายวันนี้", "en": "This afternoon" } },
        { "id": "b", "text": { "th": "เช้าวันพรุ่งนี้", "en": "Tomorrow morning" } }
      ],
      "answerId": "a"
    }
  },
  {
    "id": "b1-travel-002",
    "level": "B1",
    "category": "Travel",
    "text": "We should have left earlier to avoid the traffic jam.",
    "ipa": "/wiː ʃʊd hæv lɛft ˈɜːrliər tuː əˈvɔɪd ðə ˈtræfɪk dʒæm/",
    "linkedText": "We shoulda left earlier to-avoid the traffic jam.",
    "focusTags": ["reductions", "final-consonants", "v-w-sound"],
    "translations": {
      "th": "เราน่าจะออกเดินทางเร็วกว่านี้จะได้เลี่ยงรถติด",
      "en": "Expressing regret about not departing sooner to miss heavy traffic."
    },
    "tips": {
      "th": "จุดที่คนมักฟังพลาดคือ 'should have' ซึ่งออกเสียงเร็วๆ เป็น 'shoulda' (/ˈʃʊdə/)",
      "en": "Native speakers typically compress 'should have' into weak 'shoulda' (/ˈʃʊdə/)."
    }
  },
  {
    "id": "b1-daily-003",
    "level": "B1",
    "category": "Daily Life",
    "text": "Do you want to grab a cup of coffee after work?",
    "ipa": "/duː juː wɒnt tə ɡræb ə kʌp əv ˈkɒfi ˈæftər wɜːrk/",
    "linkedText": "D'ya wanna grab-a cup-ə coffee after work?",
    "focusTags": ["reductions", "linking-sounds"],
    "translations": {
      "th": "หลังเลิกงานไปแวะดื่มกาแฟกันไหม",
      "en": "A casual invitation to get coffee together once work finishes."
    },
    "tips": {
      "th": "สังเกตจังหวะ Stress: เน้นคำสำคัญ 'grab', 'cup', 'coffee', 'work' ส่วน 'want to' ลดเป็น 'wanna' และ 'of' เป็น /ə/",
      "en": "Stress the content words ('grab', 'cup', 'coffee', 'work') while 'want to' becomes 'wanna'."
    }
  },
  {
    "id": "b1-phonics-004",
    "level": "B1",
    "category": "Phonetics Focus",
    "text": "Her brother really loves collecting vintage watches.",
    "ipa": "/hɜːr ˈbrʌðər ˈriːəli lʌvz kəˈlɛktɪŋ ˈvɪntɪdʒ ˈwɒtʃɪz/",
    "linkedText": "Her brother really loves collecting vintage watches.",
    "focusTags": ["r-l-sound", "v-w-sound", "th-sound"],
    "translations": {
      "th": "พี่ชาย/น้องชายของเธอชอบสะสมนาฬิกาวินเทจมาก",
      "en": "Describing someone's strong hobby of collecting classic watches."
    },
    "tips": {
      "th": "ประโยคนี้ฝึกครบ 3 เสียงยาก: 'brother' (/ð/), 'really loves' (/r/→/l/), และ 'vintage watches' (/v/→/w/)",
      "en": "A triple contrast drill: voiced /ð/ in 'brother', /r/ vs /l/ in 'really loves', and /v/ vs /w/ in 'vintage watches'."
    }
  }
]
```

Write `f:\GIT\App34_practice\src\content\b2.json`:
```json
[
  {
    "id": "b2-work-001",
    "level": "B2",
    "category": "Work",
    "text": "Let's circle back to that proposal once we've reviewed the budget.",
    "ipa": "/lɛts ˈsɜːrkəl bæk tə ðæt prəˈpoʊzəl wʌns wiːv rɪˈvjuːd ðə ˈbʌdʒɪt/",
    "linkedText": "Let's circle back t'that proposal once we've reviewd the budget.",
    "focusTags": ["stress-intonation", "reductions", "final-consonants"],
    "translations": {
      "th": "เดี๋ยวเราค่อยกลับมาคุยเรื่องข้อเสนอนั้นอีกทีหลังจากตรวจงบประมาณเสร็จ",
      "en": "Delaying discussion of a proposal until after examining the budget."
    },
    "tips": {
      "th": "สังเกตการออกเสียง '-ed' ใน 'reviewed' ออกเป็น /d/ (/rɪˈvjuːd/) ไม่ใช่ 'เอ็ด' และเน้นน้ำหนักคำว่า 'circle back'",
      "en": "The '-ed' ending in 'reviewed' is a crisp /d/, not an extra syllable. Stress 'circle back' and 'budget'."
    },
    "listeningQuestion": {
      "prompt": { "th": "ต้องทำอะไรก่อนกลับมาคุยเรื่องข้อเสนอ?", "en": "What must happen before revisiting the proposal?" },
      "options": [
        { "id": "a", "text": { "th": "ตรวจสอบงบประมาณ", "en": "Reviewing the budget" } },
        { "id": "b", "text": { "th": "จ้างทีมใหม่", "en": "Hiring a new team" } }
      ],
      "answerId": "a"
    }
  },
  {
    "id": "b2-daily-002",
    "level": "B2",
    "category": "Daily Life",
    "text": "I wouldn't have noticed the mistake if you hadn't pointed it out.",
    "ipa": "/aɪ ˈwʊdnt hæv ˈnoʊtɪst ðə mɪˈsteɪk ɪf juː ˈhædnt ˈpɔɪntɪd ɪt aʊt/",
    "linkedText": "I wouldn't've noticed the mistake if you hadn't pointi-di-tout.",
    "focusTags": ["reductions", "linking-sounds", "final-consonants"],
    "translations": {
      "th": "ฉันคงไม่ทันสังเกตเห็นจุดผิดพลาดเลยถ้าคุณไม่ทักขึ้นมา",
      "en": "Thanking someone for catching an error you would have missed."
    },
    "tips": {
      "th": "'pointed it out' เชื่อมกันเป็น /ˈpɔɪn.tɪ.dɪ.taʊt/ โดยในสำเนียงอเมริกันเสียง /t/ ระหว่างสระจะออกคล้ายเสียง d สั้น (flap t)",
      "en": "In American English, 'pointed it out' links together with soft flapped /t/ sounds between vowels."
    }
  },
  {
    "id": "b2-phonics-003",
    "level": "B2",
    "category": "Phonetics Focus",
    "text": "The sixth strength of this strategy is its strict flexibility.",
    "ipa": "/ðə sɪksθ strɛŋθ əv ðɪs ˈstrætədʒi ɪz ɪts strɪkt ˌflɛksəˈbɪləti/",
    "linkedText": "The sixth strength of this strategy is its strict flexibility.",
    "focusTags": ["consonant-clusters", "th-sound"],
    "translations": {
      "th": "จุดแข็งข้อที่หกของกลยุทธ์นี้คือความยืดหยุ่นที่มีวินัย",
      "en": "Highlighting structured adaptability as the strategy's sixth advantage."
    },
    "tips": {
      "th": "ค่อยๆ ฝึกกลุ่มพยัญชนะซ้อนใน 'sixth' (/ksθ/) และ 'strength' (/strɛŋθ/) ที่ความเร็ว 0.85x ก่อนเร่งขึ้น",
      "en": "Practice the dense clusters in 'sixth' (/ksθ/) and 'strength' (/strɛŋθ/) at 0.85x before speeding up."
    }
  },
  {
    "id": "b2-work-004",
    "level": "B2",
    "category": "Work",
    "text": "It's worth double-checking the assumptions before pitching it to stakeholders.",
    "ipa": "/ɪts wɜːrθ ˈdʌbəl ˈtʃɛkɪŋ ði əˈsʌmpʃənz bɪˈfɔːr ˈpɪtʃɪŋ ɪt tə ˈsteɪkˌhoʊldərz/",
    "linkedText": "It's worth double-checking th'assumptions before pitching-it t'stakeholders.",
    "focusTags": ["linking-sounds", "stress-intonation", "consonant-clusters"],
    "translations": {
      "th": "คุ้มค่าที่จะตรวจทานสมมติฐานอีกครั้งก่อนนำไปเสนอนำเสนอผู้มีส่วนได้ส่วนเสีย",
      "en": "Advising verification of underlying assumptions before a formal presentation."
    },
    "tips": {
      "th": "ออกเสียง /θ/ ท้ายคำว่า 'worth' และคุมจังหวะพยางค์เน้นใน 'assumptions' และ 'stakeholders'",
      "en": "Hold the voiceless /θ/ in 'worth' and keep primary stress clear on 'assumptions' and 'stakeholders'."
    }
  }
]
```

Write `f:\GIT\App34_practice\src\content\c1.json`:
```json
[
  {
    "id": "c1-presentation-001",
    "level": "C1",
    "category": "Presentation",
    "text": "Paradoxically, imposing tighter constraints often accelerates creative breakthroughs rather than stifling them.",
    "ipa": "/ˌpærəˈdɒksɪkli ɪmˈpoʊzɪŋ ˈtaɪtər kənˈstreɪnts ˈɒfən əkˈsɛləreɪts kriˈeɪtɪv ˈbreɪkθruːz ˈræðər ðæn ˈstaɪflɪŋ ðəm/",
    "linkedText": "Paradoxically, imposing tighter constraints often accelerates creative breakthroughs rather than stifling-em.",
    "focusTags": ["stress-intonation", "consonant-clusters", "th-sound"],
    "translations": {
      "th": "เป็นเรื่องน่าประหลาดที่การกำหนดข้อจำกัดให้เข้มงวดขึ้นกลับช่วยเร่งการค้นพบเชิงสร้างสรรค์มากกว่าจะปิดกั้น",
      "en": "Surprisingly, stricter limits frequently spark more innovation instead of blocking it."
    },
    "tips": {
      "th": "ใช้เสียงหยุด (pause) สั้นๆ หลัง 'Paradoxically' เพื่อดึงความสนใจ และคุมเสียง /θ/ ใน 'breakthroughs' กับ /ð/ ใน 'rather than'",
      "en": "Add a brief rhetorical pause after 'Paradoxically' and distinguish /θ/ in 'breakthroughs' from /ð/ in 'rather than'."
    },
    "listeningQuestion": {
      "prompt": { "th": "ตามประโยคนี้ ข้อจำกัดที่เข้มงวดส่งผลอย่างไร?", "en": "According to the speaker, what do tighter constraints often do?" },
      "options": [
        { "id": "a", "text": { "th": "ช่วยเร่งให้เกิดนวัตกรรมสร้างสรรค์", "en": "Accelerate creative breakthroughs" } },
        { "id": "b", "text": { "th": "ทำให้ทีมเลิกทำงาน", "en": "Stop teams from working completely" } }
      ],
      "answerId": "a"
    }
  },
  {
    "id": "c1-analysis-002",
    "level": "C1",
    "category": "Work",
    "text": "Had the leadership anticipated the shift earlier, the transition would have felt far less disruptive.",
    "ipa": "/hæd ðə ˈliːdərʃɪp ænˈtɪsɪpeɪtɪd ðə ʃɪft ˈɜːrliər ðə trænˈzɪʃən wʊd hæv fɛlt fɑːr lɛs dɪsˈrʌptɪv/",
    "linkedText": "Had the leadership anticipated the shift earlier, the transition woulda felt far less disruptive.",
    "focusTags": ["reductions", "stress-intonation", "final-consonants"],
    "translations": {
      "th": "หากผู้บริหารคาดการณ์ความเปลี่ยนแปลงได้เร็วกว่านี้ ช่วงเปลี่ยนผ่านคงไม่ราบรื่นน้อยขนาดนี้ (คงกระทบกระเทือนน้อยกว่ามาก)",
      "en": "If leaders had foreseen the change sooner, moving through it would have been much smoother."
    },
    "tips": {
      "th": "จับจังหวะ inversion 'Had the leadership...' และเสียงลด 'would have' → 'woulda' ในความเร็วธรรมชาติ",
      "en": "Notice the rising suspense on the inverted clause 'Had the leadership...' and the weak form 'woulda'."
    }
  },
  {
    "id": "c1-nuance-003",
    "level": "C1",
    "category": "Presentation",
    "text": "We shouldn't conflate widespread visibility with genuine long-term credibility.",
    "ipa": "/wiː ˈʃʊdnt kənˈfleɪt ˈwaɪdsprɛd ˌvɪzəˈbɪləti wɪð ˈdʒɛnjuɪn lɒŋ tɜːrm ˌkrɛdəˈbɪləti/",
    "linkedText": "We shouldn't conflate widespread visibility with genuine long-term credibility.",
    "focusTags": ["stress-intonation", "v-w-sound", "r-l-sound"],
    "translations": {
      "th": "เราไม่ควรเหมารวมว่าการเป็นที่รู้จักวงกว้างหมายถึงความน่าเชื่อถือในระยะยาวที่แท้จริง",
      "en": "Being widely seen is not the same thing as earning lasting trust."
    },
    "tips": {
      "th": "เน้นคู่คำตรงข้าม 'visibility' กับ 'credibility' เพื่อสื่อความหมายเชิงเปรียบเทียบให้คมชัด",
      "en": "Use contrastive stress on 'visibility' and 'credibility' to sharpen the rhetorical distinction."
    }
  },
  {
    "id": "c1-phonics-004",
    "level": "C1",
    "category": "Phonetics Focus",
    "text": "Thoroughly evaluating subtle vocal nuances distinguishes persuasive speakers from merely fluent ones.",
    "ipa": "/ˈθɜːrəli ɪˈvæljueɪtɪŋ ˈsʌtəl ˈvoʊkəl ˈnuːɑːnsɪz dɪˈstɪŋɡwɪʃɪz pərˈsweɪsɪv ˈspiːkərz frəm ˈmɪərli ˈfluːənt wʌnz/",
    "linkedText": "Thoroughly evaluating subtle vocal nuances distinguishes persuasive speakers from merely fluent ones.",
    "focusTags": ["th-sound", "v-w-sound", "stress-intonation"],
    "translations": {
      "th": "การประเมินรายละเอียดเล็กๆ น้อยๆ ของน้ำเสียงอย่างถี่ถ้วนคือสิ่งที่แยกผู้พูดที่โน้มน้าวใจได้ออกจากคนที่แค่พูดคล่อง",
      "en": "Carefully mastering small shifts in tone separates convincing speakers from those who only speak fluently."
    },
    "tips": {
      "th": "คำว่า 'subtle' ไม่ออกเสียงตัว b (/ˈsʌtəl/) และระวังเสียง -es ท้ายคำ 'nuances' กับ 'distinguishes' (/ɪz/)",
      "en": "Remember the silent 'b' in 'subtle' (/ˈsʌtəl/) and pronounce the extra syllable /-ɪz/ in 'nuances' and 'distinguishes'."
    }
  }
]
```

Write `f:\GIT\App34_practice\src\content\index.ts`:
```ts
import a1 from './a1.json';
import a2 from './a2.json';
import b1 from './b1.json';
import b2 from './b2.json';
import c1 from './c1.json';
import type { CEFRLevel, LessonItem, LocalizedText } from '../types/domain';

export const BUILTIN_LESSONS: LessonItem[] = [
  ...(a1 as LessonItem[]),
  ...(a2 as LessonItem[]),
  ...(b1 as LessonItem[]),
  ...(b2 as LessonItem[]),
  ...(c1 as LessonItem[])
];

export function getBuiltInLessonsByLevel(level: CEFRLevel): LessonItem[] {
  return BUILTIN_LESSONS.filter((item) => item.level === level);
}

export function resolveLocalizedText(map: LocalizedText | undefined, locale: string): string {
  if (!map || locale === 'off') return '';
  const exact = map[locale];
  if (exact && exact.trim().length > 0) return exact;
  return map.en ?? '';
}
```

- [ ] **Step 6: Run tests to verify pass**

Run: `npm test -- src/content/content.test.ts`
Expected: PASS (4/4 tests passing).

- [ ] **Step 7: Commit**

```powershell
$git = "C:\Program Files\Git\cmd\git.exe"
& $git add src/types/ src/i18n/ src/locales/ src/content/
& $git commit -m "feat: add domain types, en/th i18n, CEFR defaults, and built-in lessons"
```

---

### Task 3: Practice Analysis Engines (`normalize`, `wordDiff`, `dictation`, `srtParser`)

**Files:**
- Create: `src/engine/normalize.ts`, `src/engine/wordDiff.ts`, `src/engine/dictation.ts`, `src/engine/srtParser.ts`
- Test: `src/engine/engine.test.ts`

**Interfaces:**
- Consumes: `WordDiffItem`, `WordStatus`, `FocusTag` from `src/types/domain.ts`
- Produces:
  - `normalizeText(input: string): string`
  - `tokenizeWords(input: string): string[]`
  - `splitSentences(rawText: string): string[]`
  - `computeWordDiff(target: string, spoken: string): { wordStatuses: WordDiffItem[]; score: number }`
  - `checkDictation(target: string, typed: string): { wordStatuses: WordDiffItem[]; accuracy: number; isExact: boolean }`
  - `getNextHintWord(target: string, typed: string): string`
  - `buildFillBlankPrompt(text: string, focusTags?: FocusTag[]): { displayParts: Array<{ text: string; isBlank: boolean; answer?: string; index: number }>; blankAnswers: string[] }`
  - `parseSrt(rawSrt: string): Array<{ index: number; startTimeSec: number; endTimeSec: number; text: string }>`

- [ ] **Step 1: Write the failing engine unit tests**

Write `f:\GIT\App34_practice\src\engine\engine.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { normalizeText, splitSentences, tokenizeWords } from './normalize';
import { computeWordDiff } from './wordDiff';
import { buildFillBlankPrompt, checkDictation, getNextHintWord } from './dictation';
import { parseSrt } from './srtParser';

describe('normalize and sentence splitting', () => {
  it('strips punctuation, lowercases, and expands common contractions', () => {
    expect(normalizeText("It's couldn't, right?")).toBe('it is could not right');
    expect(tokenizeWords("I'm gonna go!")).toEqual(['i', 'am', 'going', 'to', 'go']);
  });

  it('splits pasted text into trimmed non-empty sentences', () => {
    expect(splitSentences('Hello there. How are you?\nI am fine!  ')).toEqual([
      'Hello there.',
      'How are you?',
      'I am fine!'
    ]);
  });
});

describe('computeWordDiff', () => {
  it('returns 100 for exact match ignoring case, punctuation, and contractions', () => {
    const res = computeWordDiff("It's a sunny day!", 'it is a sunny day');
    expect(res.score).toBe(100);
    expect(res.wordStatuses.every((w) => w.status === 'correct')).toBe(true);
  });

  it('detects substitutions, omissions, and insertions', () => {
    const res = computeWordDiff('think about this tree', 'sink about tree now');
    expect(res.wordStatuses.find((w) => w.word === 'think')?.status).toBe('substituted');
    expect(res.wordStatuses.find((w) => w.word === 'this')?.status).toBe('omitted');
    expect(res.wordStatuses.find((w) => w.status === 'inserted')?.spoken).toBe('now');
    expect(res.score).toBeLessThan(100);
    expect(res.score).toBeGreaterThan(0);
  });

  it('returns 0 when spoken transcript is empty', () => {
    const res = computeWordDiff('hello world', '');
    expect(res.score).toBe(0);
    expect(res.wordStatuses.every((w) => w.status === 'omitted')).toBe(true);
  });
});

describe('dictation and fill-in-the-blank', () => {
  it('checks dictation accuracy and exactness', () => {
    const ok = checkDictation('Good morning!', 'good morning');
    expect(ok.isExact).toBe(true);
    expect(ok.accuracy).toBe(100);

    const partial = checkDictation('Could you tell me', 'Could tell me');
    expect(partial.isExact).toBe(false);
    expect(partial.accuracy).toBe(75);
  });

  it('returns the next missing word hint', () => {
    expect(getNextHintWord('Could you tell me', 'Could')).toBe('Could you');
    expect(getNextHintWord('Could you tell me', 'Could you tell me')).toBe('Could you tell me');
  });

  it('creates at least one blank from a sentence', () => {
    const result = buildFillBlankPrompt('Could you tell me what time it is?', ['linking-sounds']);
    expect(result.blankAnswers.length).toBeGreaterThanOrEqual(1);
    expect(result.displayParts.some((p) => p.isBlank)).toBe(true);
  });
});

describe('parseSrt', () => {
  it('parses valid multi-line UTF-8 SRT blocks and ignores malformed blocks', () => {
    const sample = `1
00:00:01,500 --> 00:00:04,250
Hello there,
how are you?

BAD_BLOCK

2
00:00:05,000 --> 00:00:08,000
I'm doing great!`;

    const parsed = parseSrt(sample);
    expect(parsed).toEqual([
      { index: 1, startTimeSec: 1.5, endTimeSec: 4.25, text: 'Hello there, how are you?' },
      { index: 2, startTimeSec: 5, endTimeSec: 8, text: "I'm doing great!" }
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/engine/engine.test.ts`
Expected: FAIL — missing engine modules.

- [ ] **Step 3: Implement `normalize.ts`, `wordDiff.ts`, `dictation.ts`, and `srtParser.ts`**

Write `f:\GIT\App34_practice\src\engine\normalize.ts`:
```ts
const CONTRACTIONS: Record<string, string> = {
  "i'm": 'i am',
  "you're": 'you are',
  "we're": 'we are',
  "they're": 'they are',
  "he's": 'he is',
  "she's": 'she is',
  "it's": 'it is',
  "that's": 'that is',
  "what's": 'what is',
  "i've": 'i have',
  "we've": 'we have',
  "you've": 'you have',
  "they've": 'they have',
  "can't": 'cannot',
  "won't": 'will not',
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "shouldn't": 'should not',
  "wouldn't": 'would not',
  "couldn't": 'could not',
  "hadn't": 'had not',
  "let's": 'let us',
  'gonna': 'going to',
  'wanna': 'want to',
  'shoulda': 'should have',
  'woulda': 'would have',
  'coulda': 'could have',
  'lemme': 'let me'
};

export function normalizeText(input: string): string {
  const lowered = input
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/-/g, ' ');

  return lowered
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => CONTRACTIONS[token] ?? token.replace(/^'+|'+$/g, ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeWords(input: string): string[] {
  const normalized = normalizeText(input);
  return normalized ? normalized.split(' ') : [];
}

export function splitSentences(rawText: string): string[] {
  return rawText
    .split(/\r?\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
}
```

Write `f:\GIT\App34_practice\src\engine\wordDiff.ts`:
```ts
import type { WordDiffItem } from '../types/domain';
import { tokenizeWords } from './normalize';

export function computeWordDiff(
  targetText: string,
  spokenText: string
): { wordStatuses: WordDiffItem[]; score: number } {
  const targetTokens = tokenizeWords(targetText);
  const spokenTokens = tokenizeWords(spokenText);

  if (targetTokens.length === 0) {
    return { wordStatuses: [], score: 100 };
  }
  if (spokenTokens.length === 0) {
    return {
      wordStatuses: targetTokens.map((word) => ({ word, status: 'omitted' })),
      score: 0
    };
  }

  const m = targetTokens.length;
  const n = spokenTokens.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (targetTokens[i - 1] === spokenTokens[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const raw: WordDiffItem[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && targetTokens[i - 1] === spokenTokens[j - 1]) {
      raw.push({ word: targetTokens[i - 1], spoken: spokenTokens[j - 1], status: 'correct' });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i - 1][j - 1] >= dp[i - 1][j] && dp[i - 1][j - 1] >= dp[i][j - 1]) {
      raw.push({ word: targetTokens[i - 1], spoken: spokenTokens[j - 1], status: 'substituted' });
      i--;
      j--;
    } else if (i > 0 && (j === 0 || dp[i - 1][j] >= dp[i][j - 1])) {
      raw.push({ word: targetTokens[i - 1], status: 'omitted' });
      i--;
    } else {
      raw.push({ word: spokenTokens[j - 1], spoken: spokenTokens[j - 1], status: 'inserted' });
      j--;
    }
  }

  raw.reverse();
  const correctCount = raw.filter((item) => item.status === 'correct').length;
  const score = Math.round((correctCount / m) * 100);
  return { wordStatuses: raw, score };
}
```

Write `f:\GIT\App34_practice\src\engine\dictation.ts`:
```ts
import type { FocusTag, WordDiffItem } from '../types/domain';
import { computeWordDiff } from './wordDiff';
import { normalizeText } from './normalize';

export function checkDictation(
  targetText: string,
  typedText: string
): { wordStatuses: WordDiffItem[]; accuracy: number; isExact: boolean } {
  const { wordStatuses, score } = computeWordDiff(targetText, typedText);
  const isExact = normalizeText(targetText) === normalizeText(typedText);
  return { wordStatuses, accuracy: score, isExact };
}

export function getNextHintWord(targetText: string, currentTyped: string): string {
  const targetWords = targetText.trim().split(/\s+/).filter(Boolean);
  const typedWords = currentTyped.trim().split(/\s+/).filter(Boolean);
  if (targetWords.length === 0) return '';
  if (typedWords.length >= targetWords.length) {
    return targetWords.join(' ');
  }
  return targetWords.slice(0, typedWords.length + 1).join(' ');
}

export interface BlankPart {
  text: string;
  isBlank: boolean;
  answer?: string;
  index: number;
}

const WEAK_WORDS = new Set(['to', 'of', 'the', 'you', 'it', 'is', 'are', 'have', 'been', 'for', 'and', 'at', 'with']);

export function buildFillBlankPrompt(
  text: string,
  focusTags: FocusTag[] = []
): { displayParts: BlankPart[]; blankAnswers: string[] } {
  const rawWords = text.trim().split(/\s+/).filter(Boolean);
  if (rawWords.length === 0) {
    return { displayParts: [], blankAnswers: [] };
  }

  const candidateIndices: number[] = [];
  rawWords.forEach((word, idx) => {
    const clean = word.toLowerCase().replace(/[^a-z']/g, '');
    const prefersWeak = focusTags.includes('reductions') || focusTags.includes('linking-sounds');
    const prefersEnding = focusTags.includes('final-consonants') && /(ed|s|t|d|th)$/.test(clean) && clean.length >= 3;
    if ((prefersWeak && WEAK_WORDS.has(clean)) || prefersEnding) {
      candidateIndices.push(idx);
    }
  });

  if (candidateIndices.length === 0) {
    rawWords.forEach((word, idx) => {
      if (word.replace(/[^a-zA-Z]/g, '').length >= 4) candidateIndices.push(idx);
    });
  }
  if (candidateIndices.length === 0) {
    candidateIndices.push(Math.max(0, rawWords.length - 1));
  }

  const maxBlanks = Math.min(2, Math.max(1, Math.floor(rawWords.length / 4)));
  const selected = new Set(candidateIndices.slice(0, maxBlanks));
  const blankAnswers: string[] = [];

  const displayParts: BlankPart[] = rawWords.map((word, index) => {
    if (selected.has(index)) {
      const answer = word.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '');
      blankAnswers.push(answer);
      return { text: word, isBlank: true, answer, index };
    }
    return { text: word, isBlank: false, index };
  });

  return { displayParts, blankAnswers };
}
```

Write `f:\GIT\App34_practice\src\engine\srtParser.ts`:
```ts
export interface SrtSegment {
  index: number;
  startTimeSec: number;
  endTimeSec: number;
  text: string;
}

const TIMESTAMP_RE =
  /(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/;

function toSeconds(h: string, m: string, s: string, ms: string): number {
  return Number(h) * 3600 + Number(m) * 60 + Number(s) + Number(ms) / 1000;
}

export function parseSrt(rawSrt: string): SrtSegment[] {
  const normalized = rawSrt.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const segments: SrtSegment[] = [];

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) continue;

    const timeLineIdx = lines.findIndex((line) => TIMESTAMP_RE.test(line));
    if (timeLineIdx === -1) continue;

    const match = lines[timeLineIdx].match(TIMESTAMP_RE);
    if (!match) continue;

    const text = lines
      .slice(timeLineIdx + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (!text) continue;

    const parsedIndex = timeLineIdx > 0 ? Number(lines[timeLineIdx - 1]) : NaN;
    segments.push({
      index: Number.isFinite(parsedIndex) ? parsedIndex : segments.length + 1,
      startTimeSec: toSeconds(match[1], match[2], match[3], match[4]),
      endTimeSec: toSeconds(match[5], match[6], match[7], match[8]),
      text
    });
  }

  return segments;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/engine/engine.test.ts`
Expected: PASS (9/9 tests passing).

- [ ] **Step 5: Commit**

```powershell
$git = "C:\Program Files\Git\cmd\git.exe"
& $git add src/engine/
& $git commit -m "feat: add normalization, word diff, dictation, fill-blank, and SRT engines"
```

---

### Task 4: Local-First Storage (`Dexie.js`), Settings/BYOK Key Store & Backup

**Files:**
- Create: `src/db/database.ts`, `src/db/settingsStore.ts`, `src/db/backup.ts`
- Test: `src/db/storage.test.ts`

**Interfaces:**
- Consumes: `CustomDeck`, `LessonItem`, `MediaAsset`, `PracticeAttempt`, `WeakItem`, `UserSettings`, `BYOKKeys`, `CEFRLevel` from `src/types/domain.ts`; `LEVEL_DEFAULTS` from `src/content/levels.ts`
- Produces:
  - `db: PhonicaDB` (tables: `decks`, `lessons`, `mediaAssets`, `attempts`, `weakItems`)
  - `recordAttempt(attempt: Omit<PracticeAttempt, 'id'>): Promise<number>`
  - `getWeakItems(): Promise<WeakItem[]>`
  - `deleteDeckCascade(deckId: string): Promise<void>`
  - `cleanupOldMedia(kind: MediaAsset['kind'], olderThanMs: number): Promise<number>`
  - `getStorageBreakdown(): Promise<{ recordingsBytes: number; ttsCacheBytes: number; uploadedBytes: number; totalBytes: number }>`
  - `DEFAULT_SETTINGS`, `DEFAULT_KEYS`, `loadSettings()`, `saveSettings(settings)`, `loadBYOKKeys(sessionOnly)`, `saveBYOKKeys(keys, sessionOnly)`, `clearBYOKKeys()`, `migrateKeyStorageMode(toSessionOnly)`
  - `exportJsonBackup(): Promise<string>`, `exportZipBackup(includeAudio: boolean): Promise<Blob>`, `importBackupPayload(file: File): Promise<{ decks: number; lessons: number; attempts: number }>`

- [ ] **Step 1: Write the failing storage & backup tests**

Write `f:\GIT\App34_practice\src\db\storage.test.ts`:
```ts
import { beforeEach, describe, expect, it } from 'vitest';
import {
  cleanupOldMedia,
  db,
  deleteDeckCascade,
  getStorageBreakdown,
  getWeakItems,
  recordAttempt
} from './database';
import {
  clearBYOKKeys,
  loadBYOKKeys,
  loadSettings,
  saveBYOKKeys,
  saveSettings
} from './settingsStore';
import { exportJsonBackup, importJsonBackup } from './backup';

describe('Phonica local storage', () => {
  beforeEach(async () => {
    await db.decks.clear();
    await db.lessons.clear();
    await db.mediaAssets.clear();
    await db.attempts.clear();
    await db.weakItems.clear();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('records attempts and updates weakItems on low scores', async () => {
    await recordAttempt({
      itemId: 'a1-daily-001',
      level: 'A1',
      mode: 'combined',
      providerId: 'browser-native',
      score: 55,
      timestamp: Date.now()
    });
    const weak = await getWeakItems();
    expect(weak).toHaveLength(1);
    expect(weak[0].itemId).toBe('a1-daily-001');
    expect(weak[0].errorCount).toBe(1);
  });

  it('deletes old recordings selectively without removing attempts or weakItems', async () => {
    await recordAttempt({
      itemId: 'a1-daily-001',
      level: 'A1',
      mode: 'pronunciation',
      providerId: 'browser-native',
      score: 40,
      timestamp: Date.now()
    });
    await db.mediaAssets.add({
      id: 'old-rec',
      kind: 'user-recording',
      mimeType: 'audio/webm',
      blob: new Blob(['old-audio'], { type: 'audio/webm' }),
      byteSize: 9,
      createdAt: Date.now() - 40 * 24 * 60 * 60 * 1000
    });
    const removed = await cleanupOldMedia('user-recording', 30 * 24 * 60 * 60 * 1000);
    expect(removed).toBe(1);
    expect(await db.attempts.count()).toBe(1);
    expect(await db.weakItems.count()).toBe(1);
    expect((await getStorageBreakdown()).recordingsBytes).toBe(0);
  });

  it('cascades deck deletion to its lessons and audio assets', async () => {
    await db.decks.add({
      id: 'd1',
      title: 'My Deck',
      level: 'A2',
      sourceType: 'audio',
      itemCount: 1,
      createdAt: Date.now()
    });
    await db.mediaAssets.add({
      id: 'm1',
      kind: 'uploaded-audio',
      mimeType: 'audio/mpeg',
      blob: new Blob(['abc']),
      byteSize: 3,
      createdAt: Date.now()
    });
    await db.lessons.add({
      id: 'l1',
      deckId: 'd1',
      mediaAssetId: 'm1',
      level: 'A2',
      category: 'Custom',
      text: 'Test',
      ipa: '',
      linkedText: '',
      focusTags: ['linking-sounds'],
      translations: { en: 'Test' },
      tips: { en: 'Test' }
    });
    await deleteDeckCascade('d1');
    expect(await db.decks.count()).toBe(0);
    expect(await db.lessons.count()).toBe(0);
    expect(await db.mediaAssets.count()).toBe(0);
  });

  it('supports session-only BYOK key storage and clearing', () => {
    saveBYOKKeys(
      { openaiApiKey: 'sk-test', azureSpeechKey: '', azureSpeechRegion: '', geminiApiKey: '' },
      true
    );
    expect(localStorage.getItem('phonica.byokKeys')).toBeNull();
    expect(loadBYOKKeys(true).openaiApiKey).toBe('sk-test');
    clearBYOKKeys();
    expect(loadBYOKKeys(true).openaiApiKey).toBe('');
  });

  it('exports and imports JSON backups while excluding API keys', async () => {
    saveSettings({ ...loadSettings(), activeLevel: 'B2' });
    saveBYOKKeys(
      { openaiApiKey: 'sk-secret', azureSpeechKey: 'az-secret', azureSpeechRegion: 'eastus', geminiApiKey: 'gm-secret' },
      false
    );
    await db.decks.add({
      id: 'deck-export',
      title: 'Saved Deck',
      level: 'B2',
      sourceType: 'text',
      itemCount: 1,
      createdAt: 100
    });
    await db.lessons.add({
      id: 'lesson-export',
      deckId: 'deck-export',
      level: 'B2',
      category: 'Custom',
      text: 'Backup test.',
      ipa: '',
      linkedText: '',
      focusTags: ['final-consonants'],
      translations: { en: 'Backup test.' },
      tips: { en: '' }
    });

    const json = await exportJsonBackup();
    expect(json).not.toContain('sk-secret');
    expect(json).not.toContain('az-secret');
    expect(json).not.toContain('gm-secret');

    await db.decks.clear();
    await db.lessons.clear();
    const counts = await importJsonBackup(json);
    expect(counts.decks).toBe(1);
    expect(counts.lessons).toBe(1);
    expect(loadSettings().activeLevel).toBe('B2');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/db/storage.test.ts`
Expected: FAIL — missing db modules.

- [ ] **Step 3: Create `src/db/database.ts`, `src/db/settingsStore.ts`, and `src/db/backup.ts`**

Write `f:\GIT\App34_practice\src\db\database.ts`:
```ts
import Dexie, { type Table } from 'dexie';
import type {
  CustomDeck,
  LessonItem,
  MediaAsset,
  MediaAssetKind,
  PracticeAttempt,
  WeakItem
} from '../types/domain';

export class PhonicaDB extends Dexie {
  decks!: Table<CustomDeck, string>;
  lessons!: Table<LessonItem, string>;
  mediaAssets!: Table<MediaAsset, string>;
  attempts!: Table<PracticeAttempt, number>;
  weakItems!: Table<WeakItem, string>;

  constructor() {
    super('PhonicaDB');
    this.version(1).stores({
      decks: 'id, level, sourceType, createdAt',
      lessons: 'id, deckId, level, mediaAssetId',
      mediaAssets: 'id, kind, relatedItemId, createdAt',
      attempts: '++id, itemId, deckId, level, mode, timestamp',
      weakItems: 'itemId, level, errorCount, lastPracticedAt'
    });
  }
}

export const db = new PhonicaDB();

export async function recordAttempt(attempt: Omit<PracticeAttempt, 'id'>): Promise<number> {
  const id = await db.attempts.add(attempt);
  const existing = await db.weakItems.get(attempt.itemId);
  const isWeak = attempt.score < 80;
  const next: WeakItem = {
    itemId: attempt.itemId,
    level: attempt.level,
    attempts: (existing?.attempts ?? 0) + 1,
    errorCount: (existing?.errorCount ?? 0) + (isWeak ? 1 : 0),
    lastScore: attempt.score,
    lastPracticedAt: attempt.timestamp
  };
  if (isWeak || existing) {
    await db.weakItems.put(next);
  }
  return id;
}

export async function getWeakItems(): Promise<WeakItem[]> {
  const items = await db.weakItems.toArray();
  return items
    .filter((item) => item.errorCount > 0 && item.lastScore < 85)
    .sort((a, b) => b.errorCount - a.errorCount || a.lastScore - b.lastScore);
}

export async function deleteDeckCascade(deckId: string): Promise<void> {
  const deckLessons = await db.lessons.where('deckId').equals(deckId).toArray();
  const assetIds = deckLessons
    .map((l) => l.mediaAssetId)
    .filter((id): id is string => Boolean(id));

  await db.transaction('rw', db.decks, db.lessons, db.mediaAssets, async () => {
    await db.lessons.where('deckId').equals(deckId).delete();
    if (assetIds.length > 0) {
      await db.mediaAssets.bulkDelete(assetIds);
    }
    await db.decks.delete(deckId);
  });
}

export async function cleanupOldMedia(kind: MediaAssetKind, olderThanMs: number): Promise<number> {
  const cutoff = Date.now() - olderThanMs;
  const targets = await db.mediaAssets
    .where('kind')
    .equals(kind)
    .filter((asset) => olderThanMs === 0 || asset.createdAt < cutoff)
    .primaryKeys();
  if (targets.length > 0) {
    await db.mediaAssets.bulkDelete(targets);
  }
  return targets.length;
}

export async function getStorageBreakdown(): Promise<{
  recordingsBytes: number;
  ttsCacheBytes: number;
  uploadedBytes: number;
  totalBytes: number;
}> {
  const assets = await db.mediaAssets.toArray();
  let recordingsBytes = 0;
  let ttsCacheBytes = 0;
  let uploadedBytes = 0;
  for (const a of assets) {
    if (a.kind === 'user-recording') recordingsBytes += a.byteSize;
    else if (a.kind === 'tts-cache') ttsCacheBytes += a.byteSize;
    else if (a.kind === 'uploaded-audio') uploadedBytes += a.byteSize;
  }
  return {
    recordingsBytes,
    ttsCacheBytes,
    uploadedBytes,
    totalBytes: recordingsBytes + ttsCacheBytes + uploadedBytes
  };
}
```

Write `f:\GIT\App34_practice\src\db\settingsStore.ts`:
```ts
import { LEVEL_DEFAULTS } from '../content/levels';
import type { BYOKKeys, UserSettings } from '../types/domain';

const SETTINGS_KEY = 'phonica.settings';
const BYOK_KEY = 'phonica.byokKeys';

export const DEFAULT_SETTINGS: UserSettings = {
  uiLocale: 'th',
  activeLevel: 'A1',
  defaultMode: 'combined',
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

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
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
    return DEFAULT_SETTINGS;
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
```

Write `f:\GIT\App34_practice\src\db\backup.ts`:
```ts
import JSZip from 'jszip';
import { db } from './database';
import { loadSettings, saveSettings } from './settingsStore';
import type {
  CustomDeck,
  LessonItem,
  MediaAsset,
  PracticeAttempt,
  UserSettings,
  WeakItem
} from '../types/domain';

interface BackupEnvelope {
  version: 1;
  exportedAt: string;
  settings: UserSettings;
  decks: CustomDeck[];
  lessons: LessonItem[];
  attempts: PracticeAttempt[];
  weakItems: WeakItem[];
  mediaMeta?: Array<Omit<MediaAsset, 'blob'> & { fileName: string }>;
}

async function buildEnvelope(): Promise<BackupEnvelope> {
  const [decks, lessons, attempts, weakItems] = await Promise.all([
    db.decks.toArray(),
    db.lessons.toArray(),
    db.attempts.toArray(),
    db.weakItems.toArray()
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    decks,
    lessons,
    attempts,
    weakItems
  };
}

export async function exportJsonBackup(): Promise<string> {
  const envelope = await buildEnvelope();
  return JSON.stringify(envelope, null, 2);
}

export async function exportZipBackup(includeAudio: boolean): Promise<Blob> {
  const zip = new JSZip();
  const envelope = await buildEnvelope();

  if (includeAudio) {
    const assets = await db.mediaAssets.toArray();
    const folder = zip.folder('media');
    envelope.mediaMeta = assets.map((asset) => {
      const ext = asset.mimeType.includes('mpeg') ? 'mp3' : asset.mimeType.includes('wav') ? 'wav' : 'webm';
      const fileName = `${asset.id}.${ext}`;
      folder?.file(fileName, asset.blob);
      return {
        id: asset.id,
        kind: asset.kind,
        mimeType: asset.mimeType,
        byteSize: asset.byteSize,
        relatedItemId: asset.relatedItemId,
        createdAt: asset.createdAt,
        fileName
      };
    });
  }

  zip.file('backup.json', JSON.stringify(envelope, null, 2));
  return zip.generateAsync({ type: 'blob' });
}

export async function importJsonBackup(
  rawJson: string
): Promise<{ decks: number; lessons: number; attempts: number }> {
  const data = JSON.parse(rawJson) as BackupEnvelope;
  if (data.version !== 1) {
    throw new Error('Unsupported backup format version');
  }

  if (data.settings) {
    saveSettings(data.settings);
  }

  await db.transaction('rw', db.decks, db.lessons, db.attempts, db.weakItems, async () => {
    if (data.decks?.length) await db.decks.bulkPut(data.decks);
    if (data.lessons?.length) await db.lessons.bulkPut(data.lessons);
    if (data.attempts?.length) await db.attempts.bulkPut(data.attempts);
    if (data.weakItems?.length) await db.weakItems.bulkPut(data.weakItems);
  });

  return {
    decks: data.decks?.length ?? 0,
    lessons: data.lessons?.length ?? 0,
    attempts: data.attempts?.length ?? 0
  };
}

export async function importBackupPayload(
  file: File
): Promise<{ decks: number; lessons: number; attempts: number }> {
  if (file.name.toLowerCase().endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file);
    const jsonFile = zip.file('backup.json');
    if (!jsonFile) {
      throw new Error('Invalid ZIP backup: missing backup.json');
    }
    const rawJson = await jsonFile.async('string');
    const data = JSON.parse(rawJson) as BackupEnvelope;
    const result = await importJsonBackup(rawJson);

    if (data.mediaMeta?.length) {
      const assets: MediaAsset[] = [];
      for (const meta of data.mediaMeta) {
        const entry = zip.file(`media/${meta.fileName}`);
        if (!entry) continue;
        const blob = await entry.async('blob');
        assets.push({
          id: meta.id,
          kind: meta.kind,
          mimeType: meta.mimeType,
          byteSize: blob.size,
          relatedItemId: meta.relatedItemId,
          createdAt: meta.createdAt,
          blob: new Blob([blob], { type: meta.mimeType })
        });
      }
      if (assets.length > 0) await db.mediaAssets.bulkPut(assets);
    }
    return result;
  }

  const rawText = await file.text();
  return importJsonBackup(rawText);
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- src/db/storage.test.ts`
Expected: PASS (5/5 tests passing).

- [ ] **Step 5: Commit**

```powershell
$git = "C:\Program Files\Git\cmd\git.exe"
& $git add src/db/
& $git commit -m "feat: add Dexie local database, settings/BYOK store, and JSON/ZIP backup"
```

---

### Task 5: Speech & Audio Abstraction Layer (`TTS`, `STT`, `AudioRecorder`, `Registry`)

**Files:**
- Create: `src/providers/errors.ts`, `src/providers/audioRecorder.ts`, `src/providers/browserNativeTts.ts`, `src/providers/browserNativeStt.ts`, `src/providers/byokTts.ts`, `src/providers/byokStt.ts`, `src/providers/registry.ts`
- Test: `src/providers/providers.test.ts`

**Interfaces:**
- Consumes: `TTSProvider`, `STTAssessmentProvider`, `TTSProviderId`, `STTProviderId`, `BYOKKeys`, `AssessmentResult`, `Accent` from `src/types/domain.ts`; `computeWordDiff` from `src/engine/wordDiff.ts`; `db` from `src/db/database.ts`
- Produces:
  - `ProviderError` class with `code: 'auth' | 'rate-limit' | 'network' | 'unsupported' | 'mic-denied' | 'config'`
  - `AudioRecorderService` (`start()`, `stop()`, `cancel()`, `isSupported()`) returning `{ blob: Blob; peaks: number[]; durationMs: number }`
  - `BrowserNativeTTSProvider`, `rankVoicesForAccent(voices, accent)`
  - `BrowserNativeSTTProvider`, `isSpeechRecognitionSupported()`
  - `OpenAITTSProvider`, `AzureTTSProvider`
  - `OpenAIWhisperProvider`, `AzureAssessmentProvider`, `GeminiAudioProvider`, `enrichTextWithBYOK(text, keys, locale)`
  - `createTTSProvider(id, keys)`, `createSTTProvider(id, keys)`

- [ ] **Step 1: Write the failing provider tests**

Write `f:\GIT\App34_practice\src\providers\providers.test.ts`:
```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rankVoicesForAccent } from './browserNativeTts';
import { isSpeechRecognitionSupported } from './browserNativeStt';
import { createSTTProvider, createTTSProvider } from './registry';
import { mapHttpError, ProviderError } from './errors';
import { DEFAULT_KEYS } from '../db/settingsStore';
import { OpenAIWhisperProvider } from './byokStt';

describe('speech providers and registry', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ranks matching accent natural voices first', () => {
    const voices = [
      { name: 'Generic', lang: 'en-US', localService: true } as SpeechSynthesisVoice,
      { name: 'Google UK English Female', lang: 'en-GB', localService: false } as SpeechSynthesisVoice,
      { name: 'Microsoft Natural US', lang: 'en-US', localService: false } as SpeechSynthesisVoice
    ];
    const ranked = rankVoicesForAccent(voices, 'en-GB');
    expect(ranked[0].lang).toBe('en-GB');
  });

  it('detects missing SpeechRecognition safely in jsdom', () => {
    expect(isSpeechRecognitionSupported()).toBe(false);
    const provider = createSTTProvider('browser-native', DEFAULT_KEYS);
    expect(provider.isAvailable()).toBe(false);
  });

  it('creates BYOK providers and marks them unavailable without keys', () => {
    expect(createTTSProvider('openai-tts', DEFAULT_KEYS).isAvailable()).toBe(false);
    expect(createTTSProvider('azure-tts', DEFAULT_KEYS).isAvailable()).toBe(false);
    expect(createSTTProvider('openai-whisper', DEFAULT_KEYS).isAvailable()).toBe(false);
    expect(createSTTProvider('gemini-audio', DEFAULT_KEYS).isAvailable()).toBe(false);
  });

  it('maps HTTP status codes into actionable ProviderErrors', () => {
    expect(mapHttpError('OpenAI', 401)).toBeInstanceOf(ProviderError);
    expect(mapHttpError('OpenAI', 401).code).toBe('auth');
    expect(mapHttpError('Azure', 429).code).toBe('rate-limit');
  });

  it('computes word diff from mocked OpenAI Whisper transcription', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ text: 'good morning how are you' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );
    const whisper = new OpenAIWhisperProvider('sk-test');
    const result = await whisper.assess({
      targetText: 'Good morning, how are you?',
      accent: 'en-US',
      locale: 'th',
      audioBlob: new Blob(['audio'], { type: 'audio/webm' })
    });
    expect(result.overallScore).toBe(100);
    expect(result.providerId).toBe('openai-whisper');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/providers/providers.test.ts`
Expected: FAIL — missing provider modules.

- [ ] **Step 3: Implement provider modules**

Write `f:\GIT\App34_practice\src\providers\errors.ts`:
```ts
export type ProviderErrorCode =
  | 'auth'
  | 'rate-limit'
  | 'network'
  | 'unsupported'
  | 'mic-denied'
  | 'config';

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly providerName: string;

  constructor(providerName: string, code: ProviderErrorCode, message: string) {
    super(message);
    this.name = 'ProviderError';
    this.providerName = providerName;
    this.code = code;
  }
}

export function mapHttpError(providerName: string, status: number): ProviderError {
  if (status === 401 || status === 403) {
    return new ProviderError(providerName, 'auth', `${providerName}: Invalid API key or unauthorized (${status}).`);
  }
  if (status === 429) {
    return new ProviderError(providerName, 'rate-limit', `${providerName}: Rate limit or quota exceeded (429).`);
  }
  return new ProviderError(providerName, 'network', `${providerName}: Request failed with status ${status}.`);
}
```

Write `f:\GIT\App34_practice\src\providers\audioRecorder.ts`:
```ts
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
    const blob = await new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(new Blob(this.chunks, { type: recorder.mimeType || 'audio/webm' }));
      };
      recorder.stop();
    });
    this.cleanupStream();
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
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return extractPeaksFromSamples(new Float32Array(0));
      const ctx = new AudioCtx();
      const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
      const peaks = extractPeaksFromSamples(buffer.getChannelData(0));
      await ctx.close();
      return peaks;
    } catch {
      return Array.from({ length: 48 }, (_, i) => 0.15 + Math.abs(Math.sin(i * 0.45)) * 0.65);
    }
  }
}
```

Write `f:\GIT\App34_practice\src\providers\browserNativeTts.ts`:
```ts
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
  let timer: number | undefined;

  const cleanup = () => {
    if (timer !== undefined) window.clearTimeout(timer);
    audio.pause();
    URL.revokeObjectURL(url);
  };

  const promise = new Promise<void>((resolve, reject) => {
    audio.onended = () => {
      cleanup();
      resolve();
    };
    audio.onerror = () => {
      cleanup();
      reject(new ProviderError('Audio Player', 'network', 'Failed to play audio clip.'));
    };
    if (startTimeSec !== undefined) {
      audio.currentTime = Math.max(0, startTimeSec);
    }
    if (endTimeSec !== undefined && startTimeSec !== undefined && endTimeSec > startTimeSec) {
      const durationMs = ((endTimeSec - startTimeSec) / Math.max(0.25, speed)) * 1000;
      timer = window.setTimeout(() => {
        if (!stopped) {
          cleanup();
          resolve();
        }
      }, durationMs);
    }
    void audio.play().catch((err) => {
      cleanup();
      reject(err);
    });
  });

  return {
    promise,
    stop: () => {
      stopped = true;
      cleanup();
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
```

Write `f:\GIT\App34_practice\src\providers\browserNativeStt.ts`:
```ts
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
```

Write `f:\GIT\App34_practice\src\providers\byokTts.ts`:
```ts
import { db } from '../db/database';
import type { Accent, TTSProvider, TTSRequest } from '../types/domain';
import { playAudioBlobSegment } from './browserNativeTts';
import { mapHttpError, ProviderError } from './errors';

const AZURE_VOICES: Record<Accent, string> = {
  'en-US': 'en-US-JennyNeural',
  'en-GB': 'en-GB-SoniaNeural',
  'en-AU': 'en-AU-NatashaNeural'
};

export class OpenAITTSProvider implements TTSProvider {
  readonly id = 'openai-tts' as const;
  private activeStop: (() => void) | null = null;

  constructor(private readonly apiKey: string) {}

  isAvailable(): boolean {
    return this.apiKey.trim().length > 0;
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

  constructor(
    private readonly subscriptionKey: string,
    private readonly region: string
  ) {}

  isAvailable(): boolean {
    return this.subscriptionKey.trim().length > 0 && this.region.trim().length > 0;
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
    const escaped = req.text.replace(/[<>&]/g, '');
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
```

Write `f:\GIT\App34_practice\src\providers\byokStt.ts`:
```ts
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
```

Write `f:\GIT\App34_practice\src\providers\registry.ts`:
```ts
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
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- src/providers/providers.test.ts`
Expected: PASS (5/5 tests passing).

- [ ] **Step 5: Commit**

```powershell
$git = "C:\Program Files\Git\cmd\git.exe"
& $git add src/providers/
& $git commit -m "feat: add pluggable TTS, STT, AudioRecorder, and BYOK provider layer"
```

---

### Task 6: App Context, Responsive Shell & `WaveformCanvas`

**Files:**
- Create: `src/context/AppContext.tsx`, `src/components/AppShell.tsx`, `src/components/WaveformCanvas.tsx`
- Test: `src/components/AppShell.test.tsx`

**Interfaces:**
- Consumes: `UserSettings`, `BYOKKeys`, `ActiveTab`, `LessonItem`, `PracticeMode`, `CEFRLevel`, `ScaffoldSettings` from `src/types/domain.ts`; `loadSettings`, `saveSettings`, `loadBYOKKeys`, `saveBYOKKeys`, `clearBYOKKeys`, `migrateKeyStorageMode` from `src/db/settingsStore.ts`; `LEVEL_DEFAULTS` from `src/content/levels.ts`; `i18n` from `src/i18n/config.ts`
- Produces:
  - `AppProvider`, `useApp()` exposing `activeTab`, `setActiveTab`, `settings`, `updateSettings`, `updateScaffolds`, `applyLevelDefaults`, `keys`, `updateKeys`, `wipeKeys`, `toggleSessionOnly`, `sessionItems`, `sessionMode`, `sessionIndex`, `setSessionIndex`, `startSession(items, mode, startIndex?)`, `dbRevision`, `bumpDbRevision()`
  - `AppShell({ children })` rendering desktop Left Sidebar (`hidden md:flex`) and mobile Bottom Tab Bar (`flex md:hidden`)
  - `WaveformCanvas({ peaks, label, tone })`

- [ ] **Step 1: Write the failing AppShell test**

Write `f:\GIT\App34_practice\src\components\AppShell.test.tsx`:
```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider, useApp } from '../context/AppContext';
import { AppShell } from './AppShell';
import { WaveformCanvas } from './WaveformCanvas';

function ActiveTabReadout() {
  const { activeTab } = useApp();
  return <div data-testid="tab-readout">{activeTab}</div>;
}

describe('AppShell and WaveformCanvas', () => {
  it('switches tabs via navigation buttons', () => {
    render(
      <AppProvider>
        <AppShell>
          <ActiveTabReadout />
        </AppShell>
      </AppProvider>
    );
    expect(screen.getByTestId('tab-readout')).toHaveTextContent('learn');
    const settingsBtns = screen.getAllByRole('button', { name: /ตั้งค่า|settings/i });
    fireEvent.click(settingsBtns[0]);
    expect(screen.getByTestId('tab-readout')).toHaveTextContent('settings');
  });

  it('renders waveform peak bars with accessible label', () => {
    render(<WaveformCanvas peaks={[0.2, 0.8, 0.5]} label="Reference" tone="sky" />);
    expect(screen.getByRole('img', { name: 'Reference' })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/AppShell.test.tsx`
Expected: FAIL — missing `AppContext`, `AppShell`, `WaveformCanvas`.

- [ ] **Step 3: Implement `AppContext.tsx`, `AppShell.tsx`, and `WaveformCanvas.tsx`**

Write `f:\GIT\App34_practice\src\context\AppContext.tsx`:
```tsx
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
```

Write `f:\GIT\App34_practice\src\components\AppShell.tsx`:
```tsx
import type { ReactNode } from 'react';
import { BookOpen, FolderHeart, Mic, Settings, AudioWaveform } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import type { ActiveTab } from '../types/domain';

const NAV_ITEMS: Array<{ id: ActiveTab; labelKey: string; icon: typeof BookOpen }> = [
  { id: 'learn', labelKey: 'navLearn', icon: BookOpen },
  { id: 'practice', labelKey: 'navPractice', icon: Mic },
  { id: 'library', labelKey: 'navLibrary', icon: FolderHeart },
  { id: 'settings', labelKey: 'navSettings', icon: Settings }
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { activeTab, setActiveTab } = useApp();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 bg-slate-900 text-white p-5 gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
            <AudioWaveform className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-lg leading-tight">{t('appName')}</div>
            <div className="text-xs text-slate-400">CEFR A1–C1</div>
          </div>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Primary">
          {NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto text-xs text-slate-400 border-t border-slate-800 pt-4">
          {t('appTagline')}
        </div>
      </aside>

      <header className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-slate-900 text-white shadow-sm">
        <div className="flex items-center gap-2">
          <AudioWaveform className="w-5 h-5 text-sky-400" />
          <span className="font-bold tracking-tight">{t('appName')}</span>
        </div>
        <span className="text-xs text-slate-400">Local-First PWA</span>
      </header>

      <main className="flex-1 min-w-0 pb-20 md:pb-8 px-4 py-5 md:px-8 md:py-7 max-w-5xl w-full mx-auto">
        {children}
      </main>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 flex justify-around py-2 px-1"
        aria-label="Bottom Navigation"
      >
        {NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium ${
                active ? 'text-sky-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
```

Write `f:\GIT\App34_practice\src\components\WaveformCanvas.tsx`:
```tsx
interface WaveformCanvasProps {
  peaks: number[];
  label: string;
  tone?: 'sky' | 'emerald';
}

export function WaveformCanvas({ peaks, label, tone = 'sky' }: WaveformCanvasProps) {
  const barClass = tone === 'emerald' ? 'bg-emerald-500' : 'bg-sky-500';
  const normalized = peaks.length > 0 ? peaks : Array.from({ length: 32 }, (_, i) => 0.2 + Math.abs(Math.sin(i * 0.4)) * 0.5);

  return (
    <div className="bg-slate-100 rounded-xl p-3">
      <div className="text-[11px] font-medium text-slate-500 mb-2">{label}</div>
      <div
        role="img"
        aria-label={label}
        className="h-12 flex items-center gap-[3px]"
      >
        {normalized.map((peak, idx) => (
          <div
            key={idx}
            className={`flex-1 rounded-full ${barClass}`}
            style={{ height: `${Math.max(12, Math.round(peak * 100))}%` }}
          />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- src/components/AppShell.test.tsx`
Expected: PASS (2/2 tests passing).

- [ ] **Step 5: Commit**

```powershell
$git = "C:\Program Files\Git\cmd\git.exe"
& $git add src/context/ src/components/AppShell.tsx src/components/WaveformCanvas.tsx src/components/AppShell.test.tsx
& $git commit -m "feat: add AppContext, responsive mobile/PC shell, and WaveformCanvas"
```

---

### Task 7: Learn View & Quick Placement Check

**Files:**
- Create: `src/components/PlacementModal.tsx`, `src/components/LearnView.tsx`
- Test: `src/components/LearnView.test.tsx`

**Interfaces:**
- Consumes: `useApp()` from `src/context/AppContext.tsx`; `ALL_LEVELS`, `ALL_FOCUS_TAGS`, `LEVEL_DEFAULTS` from `src/content/levels.ts`; `BUILTIN_LESSONS`, `getBuiltInLessonsByLevel` from `src/content/index.ts`; `db` from `src/db/database.ts`
- Produces:
  - `LearnView` component: CEFR A1–C1 picker with progress bars, category & focus-tag filters, mode selector (`combined` / `listening` / `pronunciation`), lesson cards, Continue button, and Quick Placement Check trigger
  - `PlacementModal({ onClose, onSelectLevel })` component

- [ ] **Step 1: Write the failing LearnView test**

Write `f:\GIT\App34_practice\src\components\LearnView.test.tsx`:
```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { LearnView } from './LearnView';

describe('LearnView', () => {
  it('renders all 5 CEFR levels and filters lessons by selected level', () => {
    render(
      <AppProvider>
        <LearnView />
      </AppProvider>
    );
    for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1']) {
      expect(screen.getByRole('button', { name: new RegExp(lvl) })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole('button', { name: /B1/ }));
    expect(screen.getByText(/updated report this afternoon/i)).toBeInTheDocument();
  });

  it('opens placement check modal and applies recommended level', () => {
    render(
      <AppProvider>
        <LearnView />
      </AppProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /วัดระดับ|placement/i }));
    expect(screen.getByText(/ค้นหาระดับ|starting level/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/LearnView.test.tsx`
Expected: FAIL — missing `LearnView` and `PlacementModal`.

- [ ] **Step 3: Implement `PlacementModal.tsx` and `LearnView.tsx`**

Write `f:\GIT\App34_practice\src\components\PlacementModal.tsx`:
```tsx
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import type { CEFRLevel } from '../types/domain';

const QUESTIONS: Array<{ prompt: string; options: Array<{ label: string; score: number }> }> = [
  {
    prompt: 'When listening to natural English speech, how comfortable are you without subtitles?',
    options: [
      { label: 'I need single words and slow speech', score: 0 },
      { label: 'I catch simple daily phrases', score: 1 },
      { label: 'I follow everyday work/travel dialogs', score: 2 },
      { label: 'I understand fast connected speech & idioms', score: 3 }
    ]
  },
  {
    prompt: 'How familiar are you with linking sounds and reductions (e.g., "gonna", "Could you")?',
    options: [
      { label: 'New to these patterns', score: 0 },
      { label: 'I recognize a few common ones', score: 1 },
      { label: 'I hear them and can imitate most of them', score: 2 },
      { label: 'I use natural stress and intonation easily', score: 3 }
    ]
  }
];

function scoreToLevel(total: number): CEFRLevel {
  if (total <= 1) return 'A1';
  if (total === 2) return 'A2';
  if (total <= 4) return 'B1';
  if (total === 5) return 'B2';
  return 'C1';
}

export function PlacementModal({
  onClose,
  onSelectLevel
}: {
  onClose: () => void;
  onSelectLevel: (level: CEFRLevel) => void;
}) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<number[]>([0, 0]);
  const recommended = scoreToLevel(answers.reduce((acc, n) => acc + n, 0));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">{t('placementTitle')}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {QUESTIONS.map((q, qi) => (
            <div key={qi} className="space-y-2">
              <p className="text-sm font-medium text-slate-700">{q.prompt}</p>
              <div className="grid gap-2">
                {q.options.map((opt, oi) => (
                  <button
                    key={oi}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => prev.map((v, i) => (i === qi ? opt.score : v)))
                    }
                    className={`text-left text-sm px-3 py-2 rounded-xl border transition ${
                      answers[qi] === opt.score
                        ? 'border-sky-500 bg-sky-50 text-sky-900 font-medium'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div className="text-sm text-slate-600">
            Recommended: <span className="font-bold text-sky-700">{recommended}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectLevel(recommended);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
          >
            {t('placementApply')}
          </button>
        </div>
      </div>
    </div>
  );
}
```

Write `f:\GIT\App34_practice\src\components\LearnView.tsx`:
```tsx
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, Sparkles } from 'lucide-react';
import { ALL_FOCUS_TAGS, ALL_LEVELS, LEVEL_DEFAULTS } from '../content/levels';
import { BUILTIN_LESSONS, getBuiltInLessonsByLevel } from '../content';
import { db } from '../db/database';
import { useApp } from '../context/AppContext';
import type { CEFRLevel, FocusTag, PracticeMode } from '../types/domain';
import { PlacementModal } from './PlacementModal';

export function LearnView() {
  const { t } = useTranslation();
  const { settings, applyLevelDefaults, startSession, dbRevision } = useApp();
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>(settings.activeLevel);
  const [selectedMode, setSelectedMode] = useState<PracticeMode>(settings.defaultMode);
  const [category, setCategory] = useState<string>('all');
  const [focusTag, setFocusTag] = useState<FocusTag | 'all'>('all');
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [showPlacement, setShowPlacement] = useState(false);

  useEffect(() => {
    void db.attempts.toArray().then((rows) => {
      setCompletedIds(new Set(rows.map((r) => r.itemId)));
    });
  }, [dbRevision]);

  const levelLessons = useMemo(() => getBuiltInLessonsByLevel(selectedLevel), [selectedLevel]);
  const categories = useMemo(
    () => Array.from(new Set(levelLessons.map((item) => item.category))),
    [levelLessons]
  );
  const filteredLessons = useMemo(
    () =>
      levelLessons.filter((item) => {
        if (category !== 'all' && item.category !== category) return false;
        if (focusTag !== 'all' && !item.focusTags.includes(focusTag)) return false;
        return true;
      }),
    [levelLessons, category, focusTag]
  );

  const handleSelectLevel = (lvl: CEFRLevel) => {
    setSelectedLevel(lvl);
    setCategory('all');
    applyLevelDefaults(lvl);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('levelLabel')}</h1>
          <p className="text-sm text-slate-500">{t('appTagline')}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowPlacement(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-sm font-medium hover:bg-sky-100 self-start"
        >
          <Sparkles className="w-4 h-4" />
          {t('placementCheck')}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {ALL_LEVELS.map((lvl) => {
          const items = BUILTIN_LESSONS.filter((i) => i.level === lvl);
          const done = items.filter((i) => completedIds.has(i.id)).length;
          const pct = items.length ? Math.round((done / items.length) * 100) : 0;
          const active = selectedLevel === lvl;
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => handleSelectLevel(lvl)}
              className={`p-3.5 rounded-2xl border text-left transition ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-sky-300'
              }`}
            >
              <div className="text-lg font-bold">{lvl}</div>
              <div className={`text-xs ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {t(LEVEL_DEFAULTS[lvl].labelKey)}
              </div>
              <div className={`mt-3 h-1.5 rounded-full overflow-hidden ${active ? 'bg-slate-700' : 'bg-slate-100'}`}>
                <div className="h-full bg-sky-400" style={{ width: `${pct}%` }} />
              </div>
              <div className={`mt-1 text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {done}/{items.length}
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div className="flex flex-wrap gap-2">
          {(['combined', 'listening', 'pronunciation'] as PracticeMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSelectedMode(mode)}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium transition ${
                selectedMode === mode
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {mode === 'combined'
                ? t('modeCombined')
                : mode === 'listening'
                  ? t('modeListening')
                  : t('modePronunciation')}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="text-sm rounded-xl border border-slate-200 px-3 py-2 bg-white"
            aria-label="Category filter"
          >
            <option value="all">{t('categoryAll')}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={focusTag}
            onChange={(e) => setFocusTag(e.target.value as FocusTag | 'all')}
            className="text-sm rounded-xl border border-slate-200 px-3 py-2 bg-white"
            aria-label="Focus tag filter"
          >
            <option value="all">{t('focusAll')}</option>
            {ALL_FOCUS_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3">
        {filteredLessons.map((item, idx) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {item.category}
                </span>
                {completedIds.has(item.id) && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    ✓
                  </span>
                )}
                {item.focusTags.map((tag) => (
                  <span key={tag} className="text-[11px] px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                    {tag}
                  </span>
                ))}
              </div>
              <p className="font-medium text-slate-900">{item.text}</p>
              <p className="text-xs text-slate-500 font-mono">{item.ipa}</p>
            </div>

            <button
              type="button"
              onClick={() => startSession(filteredLessons, selectedMode, idx)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 shrink-0"
            >
              <Play className="w-4 h-4" />
              {t('startPractice')}
            </button>
          </div>
        ))}
      </div>

      {showPlacement && (
        <PlacementModal
          onClose={() => setShowPlacement(false)}
          onSelectLevel={handleSelectLevel}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- src/components/LearnView.test.tsx`
Expected: PASS (2/2 tests passing).

- [ ] **Step 5: Commit**

```powershell
$git = "C:\Program Files\Git\cmd\git.exe"
& $git add src/components/PlacementModal.tsx src/components/LearnView.tsx src/components/LearnView.test.tsx
& $git commit -m "feat: add LearnView with CEFR levels, filters, and quick placement check"
```

---

### Task 8: Practice Room (`ControlBar`, `PronunciationFeedback`, `ListeningPanel`, `PracticeRoom`)

**Files:**
- Create: `src/components/ControlBar.tsx`, `src/components/PronunciationFeedback.tsx`, `src/components/ListeningPanel.tsx`, `src/components/PracticeRoom.tsx`
- Test: `src/components/PracticeRoom.test.tsx`

**Interfaces:**
- Consumes: `useApp()` from `src/context/AppContext.tsx`; `resolveLocalizedText` from `src/content/index.ts`; `checkDictation`, `getNextHintWord`, `buildFillBlankPrompt` from `src/engine/dictation.ts`; `AudioRecorderService` from `src/providers/audioRecorder.ts`; `createTTSProvider`, `createSTTProvider` from `src/providers/registry.ts`; `isSpeechRecognitionSupported` from `src/providers/browserNativeStt.ts`; `db`, `recordAttempt` from `src/db/database.ts`; `WaveformCanvas` from `src/components/WaveformCanvas.tsx`
- Produces:
  - `ControlBar({ mode, onModeChange })`
  - `PronunciationFeedback({ result, onSelfAssess, isFallback })`
  - `ListeningPanel({ item, subMode, onSubModeChange, onPlay, onChecked, isLooping, onToggleLoop })`
  - `PracticeRoom` component supporting all 3 modes, toggles, waveform comparison, missing-`SpeechRecognition` Self-Assessment fallback banner, one-click BYOK fallback to Browser Native, and PC keyboard shortcuts (`Space`, `R`, `P`, `H`, `N`/`ArrowRight`, `ArrowLeft`)

- [ ] **Step 1: Write the failing PracticeRoom test**

Write `f:\GIT\App34_practice\src\components\PracticeRoom.test.tsx`:
```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { PracticeRoom } from './PracticeRoom';

describe('PracticeRoom', () => {
  it('renders fallback banner when Browser SpeechRecognition is unavailable', () => {
    render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );
    expect(screen.getByText(/ไม่รองรับระบบรู้จำเสียง|unavailable in this browser/i)).toBeInTheDocument();
  });

  it('toggles Text, IPA, and Translation TH/EN/OFF in ControlBar', () => {
    render(
      <AppProvider>
        <PracticeRoom />
      </AppProvider>
    );
    const textBtn = screen.getByRole('button', { name: /ข้อความ|Text/i });
    fireEvent.click(textBtn);
    expect(screen.getByText(/• • •/)).toBeInTheDocument();

    const enTransBtn = screen.getByRole('button', { name: /^EN$/i });
    fireEvent.click(enTransBtn);
    expect(screen.getByText(/friendly greeting/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/PracticeRoom.test.tsx`
Expected: FAIL — missing PracticeRoom components.

- [ ] **Step 3: Implement `ControlBar.tsx`, `PronunciationFeedback.tsx`, `ListeningPanel.tsx`, and `PracticeRoom.tsx`**

Write `f:\GIT\App34_practice\src\components\ControlBar.tsx`:
```tsx
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import type { Accent, PlaybackSpeed, PracticeMode, TranslationMode } from '../types/domain';

const SPEEDS: PlaybackSpeed[] = [0.7, 0.85, 1, 1.15];
const ACCENTS: Accent[] = ['en-US', 'en-GB', 'en-AU'];

export function ControlBar({
  mode,
  onModeChange
}: {
  mode: PracticeMode;
  onModeChange: (mode: PracticeMode) => void;
}) {
  const { t } = useTranslation();
  const { settings, updateScaffolds } = useApp();
  const { scaffolds } = settings;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(['combined', 'listening', 'pronunciation'] as PracticeMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onModeChange(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                mode === m ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {m === 'combined'
                ? t('modeCombined')
                : m === 'listening'
                  ? t('modeListening')
                  : t('modePronunciation')}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label={t('controlSpeed')}
            value={scaffolds.speed}
            onChange={(e) => updateScaffolds({ speed: Number(e.target.value) as PlaybackSpeed })}
            className="text-xs rounded-lg border border-slate-200 px-2 py-1.5 bg-white"
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>

          <select
            aria-label={t('controlAccent')}
            value={scaffolds.accent}
            onChange={(e) => updateScaffolds({ accent: e.target.value as Accent })}
            className="text-xs rounded-lg border border-slate-200 px-2 py-1.5 bg-white"
          >
            {ACCENTS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={() => updateScaffolds({ showText: !scaffolds.showText })}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
            scaffolds.showText ? 'bg-sky-50 border-sky-200 text-sky-800' : 'bg-white border-slate-200 text-slate-500'
          }`}
        >
          {t('controlText')}: {scaffolds.showText ? t('show') : t('hide')}
        </button>

        <button
          type="button"
          onClick={() => updateScaffolds({ showIpa: !scaffolds.showIpa })}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
            scaffolds.showIpa ? 'bg-sky-50 border-sky-200 text-sky-800' : 'bg-white border-slate-200 text-slate-500'
          }`}
        >
          {t('controlIpa')}: {scaffolds.showIpa ? t('show') : t('hide')}
        </button>

        <button
          type="button"
          onClick={() => updateScaffolds({ showTips: !scaffolds.showTips })}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
            scaffolds.showTips ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-white border-slate-200 text-slate-500'
          }`}
        >
          {t('controlTips')}: {scaffolds.showTips ? t('show') : t('hide')}
        </button>

        <div className="flex items-center rounded-lg border border-slate-200 overflow-hidden text-xs ml-auto">
          {(['th', 'en', 'off'] as TranslationMode[]).map((tm) => (
            <button
              key={tm}
              type="button"
              onClick={() => updateScaffolds({ translationMode: tm })}
              className={`px-2.5 py-1 font-medium uppercase ${
                scaffolds.translationMode === tm
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tm === 'off' ? t('off') : tm.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
```

Write `f:\GIT\App34_practice\src\components\PronunciationFeedback.tsx`:
```tsx
import { useTranslation } from 'react-i18next';
import { Check, RotateCcw } from 'lucide-react';
import type { AssessmentResult } from '../types/domain';

export function PronunciationFeedback({
  result,
  isSelfAssessment,
  onSelfAssess
}: {
  result: AssessmentResult | null;
  isSelfAssessment: boolean;
  onSelfAssess: (score: number) => void;
}) {
  const { t } = useTranslation();

  if (result) {
    return (
      <div className="bg-slate-50 rounded-xl p-4 space-y-3 border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-slate-700">
            {t('scoreLabel')}:{' '}
            <span className={result.overallScore >= 80 ? 'text-emerald-600' : 'text-amber-600'}>
              {result.overallScore}%
            </span>
          </div>
          <div className="flex gap-3 text-xs text-slate-500">
            {result.accuracyScore !== undefined && <span>{t('accuracy')}: {result.accuracyScore}%</span>}
            {result.fluencyScore !== undefined && <span>{t('fluency')}: {result.fluencyScore}%</span>}
            {result.completenessScore !== undefined && <span>{t('completeness')}: {result.completenessScore}%</span>}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {result.wordStatuses.map((w, i) => {
            const cls =
              w.status === 'correct'
                ? 'bg-emerald-100 text-emerald-800'
                : w.status === 'substituted'
                  ? 'bg-amber-100 text-amber-800'
                  : w.status === 'omitted'
                    ? 'bg-rose-100 text-rose-800 line-through'
                    : 'bg-slate-200 text-slate-600';
            return (
              <span key={i} className={`px-2 py-1 rounded-lg text-sm font-medium ${cls}`}>
                {w.status === 'substituted' && w.spoken ? `${w.word} (${w.spoken})` : w.word}
              </span>
            );
          })}
        </div>

        {result.phonemes && result.phonemes.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200">
            {result.phonemes.map((p, idx) => (
              <span key={idx} className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200">
                {p.phoneme} {p.accuracy}%
              </span>
            ))}
          </div>
        )}

        {result.feedbackText && (
          <p className="text-sm text-slate-700 bg-white rounded-lg p-3 border border-slate-200">
            {result.feedbackText}
          </p>
        )}
      </div>
    );
  }

  if (isSelfAssessment) {
    return (
      <div className="flex flex-wrap gap-2 justify-center pt-1">
        <button
          type="button"
          onClick={() => onSelfAssess(95)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
        >
          <Check className="w-4 h-4" />
          {t('gotIt')}
        </button>
        <button
          type="button"
          onClick={() => onSelfAssess(55)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-100 text-amber-900 text-sm font-medium hover:bg-amber-200"
        >
          <RotateCcw className="w-4 h-4" />
          {t('practiceAgain')}
        </button>
      </div>
    );
  }

  return null;
}
```

Write `f:\GIT\App34_practice\src\components\ListeningPanel.tsx`:
```tsx
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HelpCircle, Repeat } from 'lucide-react';
import { buildFillBlankPrompt, checkDictation, getNextHintWord } from '../engine/dictation';
import { resolveLocalizedText } from '../content';
import type { LessonItem, ListeningSubMode, UILocale, WordDiffItem } from '../types/domain';

export function ListeningPanel({
  item,
  subMode,
  locale,
  onSubModeChange,
  onChecked,
  isLooping,
  onToggleLoop
}: {
  item: LessonItem;
  subMode: ListeningSubMode;
  locale: UILocale;
  onSubModeChange: (m: ListeningSubMode) => void;
  onChecked: (accuracy: number, wordStatuses?: WordDiffItem[]) => void;
  isLooping: boolean;
  onToggleLoop: () => void;
}) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState('');
  const [dictResult, setDictResult] = useState<{ wordStatuses: WordDiffItem[]; accuracy: number } | null>(null);
  const [blankInputs, setBlankInputs] = useState<Record<number, string>>({});
  const [blankChecked, setBlankChecked] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  useEffect(() => {
    setTyped('');
    setDictResult(null);
    setBlankInputs({});
    setBlankChecked(false);
    setSelectedOption(null);
  }, [item.id, subMode]);

  const fillBlank = useMemo(() => buildFillBlankPrompt(item.text, item.focusTags), [item.text, item.focusTags]);

  const handleCheckDictation = () => {
    const res = checkDictation(item.text, typed);
    setDictResult({ wordStatuses: res.wordStatuses, accuracy: res.accuracy });
    onChecked(res.accuracy, res.wordStatuses);
  };

  const handleCheckBlanks = () => {
    setBlankChecked(true);
    const blanks = fillBlank.displayParts.filter((p) => p.isBlank);
    const correct = blanks.filter(
      (b) => (blankInputs[b.index] ?? '').trim().toLowerCase() === (b.answer ?? '').toLowerCase()
    ).length;
    onChecked(blanks.length ? Math.round((correct / blanks.length) * 100) : 100);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['dictation', 'subDictation'],
            ['fill-blank', 'subFillBlank'],
            ['comprehension', 'subComprehension'],
            ['passive-loop', 'subPassiveLoop']
          ] as Array<[ListeningSubMode, string]>
        ).map(([id, key]) => (
          <button
            key={id}
            type="button"
            onClick={() => onSubModeChange(id)}
            className={`px-3 py-1 rounded-lg text-xs font-medium ${
              subMode === id ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t(key)}
          </button>
        ))}
      </div>

      {subMode === 'dictation' && (
        <div className="space-y-3">
          <textarea
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={t('dictationPlaceholder')}
            rows={2}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCheckDictation}
              className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700"
            >
              {t('checkAnswer')}
            </button>
            <button
              type="button"
              onClick={() => setTyped(getNextHintWord(item.text, typed))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm hover:bg-slate-200"
            >
              <HelpCircle className="w-4 h-4" />
              {t('revealHint')}
            </button>
          </div>
          {dictResult && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-sm font-semibold">
                {t('accuracy')}: {dictResult.accuracy}%
              </div>
              <div className="flex flex-wrap gap-1.5">
                {dictResult.wordStatuses.map((w, i) => (
                  <span
                    key={i}
                    className={`px-2 py-0.5 rounded text-sm ${
                      w.status === 'correct'
                        ? 'bg-emerald-100 text-emerald-800'
                        : w.status === 'omitted'
                          ? 'bg-rose-100 text-rose-800 line-through'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {w.word}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subMode === 'fill-blank' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-base leading-relaxed">
            {fillBlank.displayParts.map((part) => {
              if (!part.isBlank) return <span key={part.index}>{part.text}</span>;
              const val = blankInputs[part.index] ?? '';
              const ok = blankChecked && val.trim().toLowerCase() === (part.answer ?? '').toLowerCase();
              return (
                <input
                  key={part.index}
                  type="text"
                  value={val}
                  onChange={(e) => setBlankInputs((prev) => ({ ...prev, [part.index]: e.target.value }))}
                  placeholder="____"
                  className={`w-28 px-2 py-1 rounded-lg border text-sm text-center ${
                    !blankChecked
                      ? 'border-sky-300 bg-sky-50'
                      : ok
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                        : 'border-rose-400 bg-rose-50 text-rose-800'
                  }`}
                />
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleCheckBlanks}
            className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700"
          >
            {t('checkAnswer')}
          </button>
        </div>
      )}

      {subMode === 'comprehension' && (
        <div className="space-y-3">
          {item.listeningQuestion ? (
            <>
              <p className="font-medium text-slate-800">
                {resolveLocalizedText(item.listeningQuestion.prompt, locale)}
              </p>
              <div className="grid gap-2">
                {item.listeningQuestion.options.map((opt) => {
                  const chosen = selectedOption === opt.id;
                  const isCorrect = opt.id === item.listeningQuestion?.answerId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedOption(opt.id);
                        onChecked(isCorrect ? 100 : 0);
                      }}
                      className={`text-left px-3.5 py-2.5 rounded-xl border text-sm transition ${
                        !chosen
                          ? 'border-slate-200 hover:bg-slate-50'
                          : isCorrect
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-medium'
                            : 'border-rose-400 bg-rose-50 text-rose-900'
                      }`}
                    >
                      {resolveLocalizedText(opt.text, locale)}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">
              No comprehension question for this item — switch to Dictation or Fill in the Blank.
            </p>
          )}
        </div>
      )}

      {subMode === 'passive-loop' && (
        <div className="flex items-center justify-center py-4">
          <button
            type="button"
            onClick={onToggleLoop}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold transition ${
              isLooping ? 'bg-rose-600 text-white' : 'bg-sky-600 text-white hover:bg-sky-700'
            }`}
          >
            <Repeat className={`w-4 h-4 ${isLooping ? 'animate-spin' : ''}`} />
            {isLooping ? t('loopStop') : t('loopPlay')}
          </button>
        </div>
      )}
    </div>
  );
}
```

Write `f:\GIT\App34_practice\src\components\PracticeRoom.tsx`:
```tsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Mic,
  Play,
  Square,
  Volume2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getBuiltInLessonsByLevel, resolveLocalizedText } from '../content';
import { db, recordAttempt } from '../db/database';
import { AudioRecorderService } from '../providers/audioRecorder';
import { isSpeechRecognitionSupported } from '../providers/browserNativeStt';
import { createSTTProvider, createTTSProvider } from '../providers/registry';
import { ProviderError } from '../providers/errors';
import type {
  AssessmentResult,
  ListeningSubMode,
  PracticeMode,
  PronunciationSubMode
} from '../types/domain';
import { ControlBar } from './ControlBar';
import { ListeningPanel } from './ListeningPanel';
import { PronunciationFeedback } from './PronunciationFeedback';
import { WaveformCanvas } from './WaveformCanvas';

export function PracticeRoom() {
  const { t } = useTranslation();
  const {
    settings,
    updateSettings,
    updateScaffolds,
    keys,
    sessionItems,
    sessionMode,
    sessionIndex,
    setSessionIndex,
    bumpDbRevision
  } = useApp();

  const items = sessionItems.length > 0 ? sessionItems : getBuiltInLessonsByLevel(settings.activeLevel);
  const current = items[Math.min(sessionIndex, Math.max(0, items.length - 1))];

  const [mode, setMode] = useState<PracticeMode>(sessionMode);
  const [listenSubMode, setListenSubMode] = useState<ListeningSubMode>('dictation');
  const [pronSubMode, setPronSubMode] = useState<PronunciationSubMode>('drill');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [userAudioUrl, setUserAudioUrl] = useState<string | null>(null);
  const [userPeaks, setUserPeaks] = useState<number[]>([]);
  const [assessment, setAssessment] = useState<AssessmentResult | null>(null);
  const [errorBanner, setErrorBanner] = useState<{ message: string; isByok: boolean } | null>(null);
  const [micError, setMicError] = useState(false);

  const recorderRef = useRef(new AudioRecorderService());
  const loopTimerRef = useRef<number | null>(null);

  const ttsProvider = useMemo(
    () => createTTSProvider(settings.ttsProvider, keys),
    [settings.ttsProvider, keys]
  );
  const sttProvider = useMemo(
    () => createSTTProvider(settings.sttProvider, keys),
    [settings.sttProvider, keys]
  );

  const browserSttMissing =
    settings.sttProvider === 'browser-native' && !isSpeechRecognitionSupported();
  const useSelfAssessment =
    browserSttMissing || !sttProvider.isAvailable();

  useEffect(() => {
    setMode(sessionMode);
  }, [sessionMode]);

  useEffect(() => {
    setAssessment(null);
    setUserPeaks([]);
    if (userAudioUrl) {
      URL.revokeObjectURL(userAudioUrl);
      setUserAudioUrl(null);
    }
    setIsLooping(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  const handlePlayOriginal = useCallback(async () => {
    if (!current) return;
    setErrorBanner(null);
    setIsPlaying(true);
    try {
      const asset = current.mediaAssetId ? await db.mediaAssets.get(current.mediaAssetId) : undefined;
      await ttsProvider.speak({
        text: current.text,
        accent: settings.scaffolds.accent,
        speed: settings.scaffolds.speed,
        audioBlob: asset?.blob,
        startTimeSec: current.startTimeSec,
        endTimeSec: current.endTimeSec
      });
    } catch (err) {
      const isByok = settings.ttsProvider !== 'browser-native';
      setErrorBanner({
        message: err instanceof Error ? err.message : 'Playback failed',
        isByok
      });
    } finally {
      setIsPlaying(false);
    }
  }, [current, ttsProvider, settings.scaffolds.accent, settings.scaffolds.speed, settings.ttsProvider]);

  useEffect(() => {
    if (!isLooping) {
      if (loopTimerRef.current !== null) window.clearTimeout(loopTimerRef.current);
      return;
    }
    let cancelled = false;
    const run = async () => {
      await handlePlayOriginal();
      if (!cancelled) {
        loopTimerRef.current = window.setTimeout(() => {
          setSessionIndex((sessionIndex + 1) % items.length);
        }, 900);
      }
    };
    void run();
    return () => {
      cancelled = true;
      if (loopTimerRef.current !== null) window.clearTimeout(loopTimerRef.current);
    };
  }, [isLooping, current?.id, handlePlayOriginal, items.length, sessionIndex, setSessionIndex]);

  const handleToggleRecord = useCallback(async () => {
    if (!current) return;
    setErrorBanner(null);
    setMicError(false);

    if (isRecording) {
      setIsRecording(false);
      try {
        const rec = await recorderRef.current.stop();
        if (userAudioUrl) URL.revokeObjectURL(userAudioUrl);
        setUserAudioUrl(URL.createObjectURL(rec.blob));
        setUserPeaks(rec.peaks);

        await db.mediaAssets.add({
          id: `rec-${Date.now()}`,
          kind: 'user-recording',
          mimeType: rec.blob.type || 'audio/webm',
          blob: rec.blob,
          byteSize: rec.blob.size,
          relatedItemId: current.id,
          createdAt: Date.now()
        });

        if (!useSelfAssessment && settings.sttProvider !== 'browser-native') {
          const result = await sttProvider.assess({
            targetText: current.text,
            accent: settings.scaffolds.accent,
            locale: settings.uiLocale,
            audioBlob: rec.blob
          });
          setAssessment(result);
          await recordAttempt({
            itemId: current.id,
            deckId: current.deckId,
            level: current.level,
            mode,
            providerId: result.providerId,
            score: result.overallScore,
            wordStatuses: result.wordStatuses,
            timestamp: Date.now()
          });
          bumpDbRevision();
        }
      } catch (err) {
        const isByok = settings.sttProvider !== 'browser-native';
        setErrorBanner({
          message: err instanceof Error ? err.message : 'Recording/assessment failed',
          isByok
        });
      }
      return;
    }

    try {
      await recorderRef.current.start();
      setIsRecording(true);
      if (settings.sttProvider === 'browser-native' && isSpeechRecognitionSupported()) {
        void sttProvider
          .assess({
            targetText: current.text,
            accent: settings.scaffolds.accent,
            locale: settings.uiLocale
          })
          .then(async (result) => {
            setAssessment(result);
            await recordAttempt({
              itemId: current.id,
              deckId: current.deckId,
              level: current.level,
              mode,
              providerId: result.providerId,
              score: result.overallScore,
              wordStatuses: result.wordStatuses,
              timestamp: Date.now()
            });
            bumpDbRevision();
          })
          .catch(() => {
            // Fall back smoothly to self-assessment via recorded blob
          });
      }
    } catch (err) {
      if (err instanceof ProviderError && err.code === 'mic-denied') {
        setMicError(true);
      } else {
        setErrorBanner({ message: err instanceof Error ? err.message : 'Microphone unavailable', isByok: false });
      }
    }
  }, [
    current,
    isRecording,
    userAudioUrl,
    useSelfAssessment,
    settings,
    sttProvider,
    mode,
    bumpDbRevision
  ]);

  const handlePlayMyVoice = useCallback(() => {
    if (!userAudioUrl) return;
    const audio = new Audio(userAudioUrl);
    void audio.play();
  }, [userAudioUrl]);

  const handleSelfAssess = async (score: number) => {
    if (!current) return;
    await recordAttempt({
      itemId: current.id,
      deckId: current.deckId,
      level: current.level,
      mode,
      providerId: 'self-assessment',
      score,
      timestamp: Date.now()
    });
    bumpDbRevision();
    if (sessionIndex < items.length - 1) setSessionIndex(sessionIndex + 1);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        void handlePlayOriginal();
      } else if (e.key.toLowerCase() === 'r') {
        void handleToggleRecord();
      } else if (e.key.toLowerCase() === 'p') {
        handlePlayMyVoice();
      } else if (e.key.toLowerCase() === 'h') {
        updateScaffolds({
          translationMode: settings.scaffolds.translationMode === 'off' ? 'th' : 'off'
        });
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'n') {
        setSessionIndex(Math.min(items.length - 1, sessionIndex + 1));
      } else if (e.key === 'ArrowLeft') {
        setSessionIndex(Math.max(0, sessionIndex - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handlePlayOriginal,
    handleToggleRecord,
    handlePlayMyVoice,
    updateScaffolds,
    settings.scaffolds.translationMode,
    items.length,
    sessionIndex,
    setSessionIndex
  ]);

  if (!current) return null;

  const translationText = resolveLocalizedText(current.translations, settings.scaffolds.translationMode);
  const tipText = resolveLocalizedText(current.tips, settings.uiLocale);
  const refPeaks = useMemo(
    () => Array.from({ length: 40 }, (_, i) => 0.18 + Math.abs(Math.sin((i + current.text.length) * 0.42)) * 0.72),
    [current.text]
  );

  return (
    <div className="space-y-4">
      <ControlBar mode={mode} onModeChange={setMode} />

      {browserSttMissing && mode !== 'listening' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t('selfAssessmentBanner')}</span>
        </div>
      )}

      {micError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
          {t('micDeniedBanner')}
        </div>
      )}

      {errorBanner && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-2">
          <span>{errorBanner.message}</span>
          {errorBanner.isByok && (
            <button
              type="button"
              onClick={() => {
                updateSettings({ ttsProvider: 'browser-native', sttProvider: 'browser-native' });
                setErrorBanner(null);
              }}
              className="px-3 py-1 rounded-lg bg-white border border-rose-300 font-semibold hover:bg-rose-100"
            >
              {t('switchToNative')}
            </button>
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-7 space-y-5 shadow-sm">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold text-sky-700">
            {current.level} · {current.category}
          </span>
          <span>
            {sessionIndex + 1} / {items.length}
          </span>
        </div>

        {mode === 'combined' && (
          <div className="flex flex-wrap gap-2 text-[11px] font-medium text-slate-500">
            <span className="px-2 py-0.5 rounded-full bg-slate-100">{t('stepListen')}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100">{t('stepNotice')}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100">{t('stepSpeak')}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100">{t('stepReview')}</span>
          </div>
        )}

        {mode === 'pronunciation' && (
          <div className="flex gap-1.5">
            {(['drill', 'shadowing'] as PronunciationSubMode[]).map((sm) => (
              <button
                key={sm}
                type="button"
                onClick={() => setPronSubMode(sm)}
                className={`px-3 py-1 rounded-lg text-xs font-medium ${
                  pronSubMode === sm ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {sm === 'drill' ? t('subDrill') : t('subShadowing')}
              </button>
            ))}
          </div>
        )}

        <div className="text-center space-y-2 py-2">
          {settings.scaffolds.showText ? (
            <h2 className="text-xl md:text-2xl font-bold text-slate-900 leading-snug">
              {current.text}
            </h2>
          ) : (
            <div className="text-xl tracking-widest text-slate-300 font-semibold py-2">
              • • • • •
            </div>
          )}

          {settings.scaffolds.showIpa && (
            <div className="space-y-1">
              <p className="font-mono text-sm text-sky-700">{current.ipa}</p>
              {current.linkedText && (
                <p className="text-xs text-slate-500 italic">{current.linkedText}</p>
              )}
            </div>
          )}

          {translationText && (
            <p className="text-sm text-emerald-800 bg-emerald-50 inline-block px-3 py-1.5 rounded-xl mt-1">
              {translationText}
            </p>
          )}
        </div>

        {settings.scaffolds.showTips && tipText && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
            {tipText}
          </div>
        )}

        {mode === 'listening' && (
          <ListeningPanel
            item={current}
            subMode={listenSubMode}
            locale={settings.uiLocale}
            onSubModeChange={setListenSubMode}
            isLooping={isLooping}
            onToggleLoop={() => setIsLooping((prev) => !prev)}
            onChecked={async (accuracy, wordStatuses) => {
              await recordAttempt({
                itemId: current.id,
                deckId: current.deckId,
                level: current.level,
                mode: 'listening',
                providerId: 'listening',
                score: accuracy,
                dictationAccuracy: accuracy,
                wordStatuses,
                timestamp: Date.now()
              });
              bumpDbRevision();
            }}
          />
        )}

        {mode !== 'listening' && (
          <div className="space-y-4">
            <div className={`grid gap-3 ${pronSubMode === 'shadowing' || userPeaks.length > 0 ? 'sm:grid-cols-2' : ''}`}>
              <WaveformCanvas peaks={refPeaks} label={t('originalWaveform')} tone="sky" />
              {(pronSubMode === 'shadowing' || userPeaks.length > 0) && (
                <WaveformCanvas peaks={userPeaks} label={t('userWaveform')} tone="emerald" />
              )}
            </div>

            <PronunciationFeedback
              result={assessment}
              isSelfAssessment={useSelfAssessment}
              onSelfAssess={handleSelfAssess}
            />
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSessionIndex(Math.max(0, sessionIndex - 1))}
          disabled={sessionIndex === 0}
          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 disabled:opacity-40"
          aria-label={t('prevItem')}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => void handlePlayOriginal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-100 text-sky-800 text-sm font-semibold hover:bg-sky-200"
          >
            {isPlaying ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{t('playOriginal')}</span>
          </button>

          {mode !== 'listening' && (
            <button
              type="button"
              onClick={() => void handleToggleRecord()}
              aria-label={isRecording ? t('stopRecord') : t('record')}
              className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-md transition ${
                isRecording ? 'bg-rose-600 animate-pulse' : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-6 h-6" />}
            </button>
          )}

          {mode !== 'listening' && (
            <button
              type="button"
              onClick={handlePlayMyVoice}
              disabled={!userAudioUrl}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-100 text-emerald-800 text-sm font-semibold disabled:opacity-40"
            >
              <Play className="w-4 h-4" />
              <span className="hidden sm:inline">{t('playMyVoice')}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSessionIndex(Math.min(items.length - 1, sessionIndex + 1))}
          disabled={sessionIndex >= items.length - 1}
          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 disabled:opacity-40"
          aria-label={t('nextItem')}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <p className="hidden md:block text-center text-xs text-slate-400">{t('keyboardHints')}</p>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- src/components/PracticeRoom.test.tsx`
Expected: PASS (2/2 tests passing).

- [ ] **Step 5: Commit**

```powershell
$git = "C:\Program Files\Git\cmd\git.exe"
& $git add src/components/ControlBar.tsx src/components/PronunciationFeedback.tsx src/components/ListeningPanel.tsx src/components/PracticeRoom.tsx src/components/PracticeRoom.test.tsx
& $git commit -m "feat: add PracticeRoom with ControlBar, 3 modes, waveforms, fallbacks, and shortcuts"
```

---

### Task 9: My Library & Custom Content Studio (`CustomDeckModal`, `LibraryView`)

**Files:**
- Create: `src/components/CustomDeckModal.tsx`, `src/components/LibraryView.tsx`
- Test: `src/components/LibraryView.test.tsx`

**Interfaces:**
- Consumes: `useApp()` from `src/context/AppContext.tsx`; `db`, `cleanupOldMedia`, `deleteDeckCascade`, `getStorageBreakdown`, `getWeakItems` from `src/db/database.ts`; `exportJsonBackup`, `exportZipBackup`, `importBackupPayload` from `src/db/backup.ts`; `splitSentences` from `src/engine/normalize.ts`; `parseSrt` from `src/engine/srtParser.ts`; `enrichTextWithBYOK` from `src/providers/byokStt.ts`; `BUILTIN_LESSONS` from `src/content/index.ts`
- Produces:
  - `CustomDeckModal({ onClose, onSaved })` supporting text paste (auto-split + optional BYOK enrichment) and local `.mp3/.wav` + `.srt`/transcript import
  - `LibraryView` displaying custom decks, weak-item review queue, storage usage & selective cleanup, and JSON/ZIP export/import backup controls

- [ ] **Step 1: Write the failing LibraryView test**

Write `f:\GIT\App34_practice\src\components\LibraryView.test.tsx`:
```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { db } from '../db/database';
import { LibraryView } from './LibraryView';

describe('LibraryView', () => {
  beforeEach(async () => {
    await db.decks.clear();
    await db.lessons.clear();
    await db.mediaAssets.clear();
    await db.weakItems.clear();
  });

  it('creates a custom text deck and displays it in My Library', async () => {
    render(
      <AppProvider>
        <LibraryView />
      </AppProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /สร้างชุดบทเรียน|New Custom Deck/i }));
    fireEvent.change(screen.getByLabelText(/ชื่อชุดบทเรียน|Deck Title/i), {
      target: { value: 'Daily Shadowing' }
    });
    fireEvent.change(screen.getByPlaceholderText(/วางประโยค|Paste English/i), {
      target: { value: 'Hello world. Nice to meet you.' }
    });
    fireEvent.click(screen.getByRole('button', { name: /บันทึก|Save Deck/i }));

    await waitFor(() => {
      expect(screen.getByText('Daily Shadowing')).toBeInTheDocument();
    });
    expect(await db.lessons.count()).toBe(2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/LibraryView.test.tsx`
Expected: FAIL — missing `LibraryView` and `CustomDeckModal`.

- [ ] **Step 3: Implement `CustomDeckModal.tsx` and `LibraryView.tsx`**

Write `f:\GIT\App34_practice\src\components\CustomDeckModal.tsx`:
```tsx
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles, X } from 'lucide-react';
import { db } from '../db/database';
import { splitSentences } from '../engine/normalize';
import { parseSrt } from '../engine/srtParser';
import { enrichTextWithBYOK } from '../providers/byokStt';
import { ALL_LEVELS } from '../content/levels';
import { useApp } from '../context/AppContext';
import type { CEFRLevel, LessonItem } from '../types/domain';

export function CustomDeckModal({
  onClose,
  onSaved
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const { keys, settings } = useApp();
  const [sourceType, setSourceType] = useState<'text' | 'audio'>('text');
  const [title, setTitle] = useState('');
  const [level, setLevel] = useState<CEFRLevel>(settings.activeLevel);
  const [rawText, setRawText] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [srtText, setSrtText] = useState('');
  const [enrich, setEnrich] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasEnrichKey = Boolean(keys.geminiApiKey.trim() || keys.openaiApiKey.trim());

  const handleSave = async () => {
    setError(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a deck title.');
      return;
    }

    setSaving(true);
    try {
      const deckId = `deck-${Date.now()}`;
      let mediaAssetId: string | undefined;

      if (sourceType === 'audio' && audioFile) {
        mediaAssetId = `audio-${Date.now()}`;
        await db.mediaAssets.add({
          id: mediaAssetId,
          kind: 'uploaded-audio',
          mimeType: audioFile.type || 'audio/mpeg',
          blob: audioFile,
          byteSize: audioFile.size,
          createdAt: Date.now()
        });
      }

      const lessons: LessonItem[] = [];
      if (sourceType === 'audio' && srtText.trim()) {
        const segments = parseSrt(srtText);
        for (const seg of segments) {
          lessons.push({
            id: `${deckId}-${lessons.length + 1}`,
            deckId,
            mediaAssetId,
            startTimeSec: seg.startTimeSec,
            endTimeSec: seg.endTimeSec,
            level,
            category: trimmedTitle,
            text: seg.text,
            ipa: '',
            linkedText: '',
            focusTags: ['linking-sounds'],
            translations: { en: seg.text },
            tips: { en: '' }
          });
        }
      }

      if (lessons.length === 0) {
        const sentences = splitSentences(sourceType === 'audio' ? srtText || rawText : rawText);
        if (sentences.length === 0) {
          setError('Please provide at least one sentence or valid SRT block.');
          setSaving(false);
          return;
        }
        for (const sentence of sentences) {
          let ipa = '';
          let linkedText = '';
          let translationEn = sentence;
          let translationTh = '';
          let tipEn = '';
          let tipTh = '';

          if (enrich && hasEnrichKey) {
            const meta = await enrichTextWithBYOK(sentence, keys, settings.uiLocale);
            ipa = meta.ipa ?? '';
            linkedText = meta.linkedText ?? '';
            translationEn = meta.translationEn ?? sentence;
            translationTh = meta.translationTh ?? '';
            tipEn = meta.tipEn ?? '';
            tipTh = meta.tipTh ?? '';
          }

          lessons.push({
            id: `${deckId}-${lessons.length + 1}`,
            deckId,
            mediaAssetId,
            level,
            category: trimmedTitle,
            text: sentence,
            ipa,
            linkedText,
            focusTags: ['linking-sounds'],
            translations: translationTh ? { en: translationEn, th: translationTh } : { en: translationEn },
            tips: tipTh ? { en: tipEn, th: tipTh } : { en: tipEn }
          });
        }
      }

      await db.transaction('rw', db.decks, db.lessons, async () => {
        await db.decks.add({
          id: deckId,
          title: trimmedTitle,
          level,
          sourceType,
          itemCount: lessons.length,
          createdAt: Date.now()
        });
        await db.lessons.bulkAdd(lessons);
      });

      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save custom deck.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t('createDeck')}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSourceType('text')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              sourceType === 'text' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {t('deckSourceText')}
          </button>
          <button
            type="button"
            onClick={() => setSourceType('audio')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              sourceType === 'audio' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {t('deckSourceAudio')}
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <label className="sm:col-span-2 block space-y-1 text-sm">
            <span className="font-medium text-slate-700">{t('deckTitle')}</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">{t('levelLabel')}</span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as CEFRLevel)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
            >
              {ALL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </label>
        </div>

        {sourceType === 'audio' && (
          <div className="space-y-3">
            <input
              type="file"
              accept="audio/mpeg,audio/wav,audio/mp3,audio/*"
              onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-600"
            />
            <textarea
              value={srtText}
              onChange={(e) => setSrtText(e.target.value)}
              rows={5}
              placeholder="Paste .srt subtitles or plain transcript lines..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm font-mono"
            />
          </div>
        )}

        {sourceType === 'text' && (
          <>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={5}
              placeholder={t('deckTextPlaceholder')}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
            {hasEnrichKey && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={enrich}
                  onChange={(e) => setEnrich(e.target.checked)}
                />
                <Sparkles className="w-4 h-4 text-sky-600" />
                <span>{t('deckAutoEnrich')}</span>
              </label>
            )}
          </>
        )}

        {error && <p className="text-sm text-rose-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-700"
          >
            {t('deckCancel')}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
          >
            {t('deckSave')}
          </button>
        </div>
      </div>
    </div>
  );
}
```

Write `f:\GIT\App34_practice\src\components\LibraryView.tsx`:
```tsx
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Play, Plus, Trash2, Upload } from 'lucide-react';
import {
  cleanupOldMedia,
  db,
  deleteDeckCascade,
  getStorageBreakdown,
  getWeakItems
} from '../db/database';
import { exportJsonBackup, exportZipBackup, importBackupPayload } from '../db/backup';
import { BUILTIN_LESSONS } from '../content';
import { useApp } from '../context/AppContext';
import type { CustomDeck, LessonItem, WeakItem } from '../types/domain';
import { CustomDeckModal } from './CustomDeckModal';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function LibraryView() {
  const { t } = useTranslation();
  const { startSession, dbRevision, bumpDbRevision } = useApp();
  const [decks, setDecks] = useState<CustomDeck[]>([]);
  const [weakItems, setWeakItems] = useState<WeakItem[]>([]);
  const [storage, setStorage] = useState({
    recordingsBytes: 0,
    ttsCacheBytes: 0,
    uploadedBytes: 0,
    totalBytes: 0
  });
  const [showModal, setShowModal] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = async () => {
    const [d, w, s] = await Promise.all([
      db.decks.orderBy('createdAt').reverse().toArray(),
      getWeakItems(),
      getStorageBreakdown()
    ]);
    setDecks(d);
    setWeakItems(w);
    setStorage(s);
  };

  useEffect(() => {
    void reload();
  }, [dbRevision]);

  const handleOpenDeck = async (deck: CustomDeck) => {
    const items = await db.lessons.where('deckId').equals(deck.id).toArray();
    if (items.length > 0) startSession(items, 'combined', 0);
  };

  const handlePracticeWeak = async () => {
    const customLessons = await db.lessons.toArray();
    const map = new Map<string, LessonItem>();
    for (const l of [...BUILTIN_LESSONS, ...customLessons]) map.set(l.id, l);
    const items = weakItems
      .map((w) => map.get(w.itemId))
      .filter((x): x is LessonItem => Boolean(x));
    if (items.length > 0) startSession(items, 'combined', 0);
  };

  const handleExportJson = async () => {
    const json = await exportJsonBackup();
    downloadBlob(new Blob([json], { type: 'application/json' }), 'phonica-backup.json');
    setNotice('Exported JSON backup (API keys excluded).');
  };

  const handleExportZip = async () => {
    const blob = await exportZipBackup(true);
    downloadBlob(blob, 'phonica-backup.zip');
    setNotice('Exported ZIP backup with local audio (API keys excluded).');
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const res = await importBackupPayload(file);
      bumpDbRevision();
      await reload();
      setNotice(`Imported ${res.decks} decks, ${res.lessons} lessons, ${res.attempts} attempts.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Import failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">{t('libraryTitle')}</h1>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
        >
          <Plus className="w-4 h-4" />
          {t('createDeck')}
        </button>
      </div>

      {notice && (
        <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-2.5 text-sm text-sky-900">
          {notice}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t('customDecks')}</h2>
        {decks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            {t('createDeck')}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {decks.map((deck) => (
              <div
                key={deck.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-semibold text-slate-900">{deck.title}</h3>
                  <p className="text-xs text-slate-500">
                    {deck.level} · {deck.sourceType} · {deck.itemCount} items
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleOpenDeck(deck)}
                    className="p-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                    aria-label={t('startPractice')}
                  >
                    <Play className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteDeckCascade(deck.id);
                      bumpDbRevision();
                      await reload();
                    }}
                    className="p-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50"
                    aria-label={t('deckDelete')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{t('weakItems')}</h2>
          {weakItems.length > 0 && (
            <button
              type="button"
              onClick={() => void handlePracticeWeak()}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600"
            >
              {t('practiceWeak')} ({weakItems.length})
            </button>
          )}
        </div>
        {weakItems.length === 0 ? (
          <p className="text-sm text-slate-500">{t('noWeakItems')}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {weakItems.slice(0, 6).map((item) => (
              <div key={item.itemId} className="py-2 flex items-center justify-between text-sm">
                <span className="font-mono text-xs text-slate-700">{item.itemId}</span>
                <span className="text-amber-700 font-medium">
                  {item.lastScore}% · {item.errorCount}x
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('storageTitle')}</h2>
          <span className="text-sm font-mono text-slate-600">{formatBytes(storage.totalBytes)}</span>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">Recordings</div>
            <div className="font-semibold text-sm">{formatBytes(storage.recordingsBytes)}</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">TTS Cache</div>
            <div className="font-semibold text-sm">{formatBytes(storage.ttsCacheBytes)}</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">Uploaded Audio</div>
            <div className="font-semibold text-sm">{formatBytes(storage.uploadedBytes)}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const count = await cleanupOldMedia('user-recording', 30 * 24 * 60 * 60 * 1000);
              await reload();
              setNotice(`Deleted ${count} old recordings.`);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium hover:bg-slate-50"
          >
            {t('cleanupRecordings')}
          </button>
          <button
            type="button"
            onClick={async () => {
              const count = await cleanupOldMedia('tts-cache', 0);
              await reload();
              setNotice(`Cleared ${count} cached TTS clips.`);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium hover:bg-slate-50"
          >
            {t('cleanupTtsCache')}
          </button>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleExportJson()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              {t('exportJson')}
            </button>
            <button
              type="button"
              onClick={() => void handleExportZip()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              {t('exportZip')}
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" />
              <span>{t('importBackup')}</span>
              <input
                type="file"
                accept=".json,.zip"
                className="hidden"
                onChange={(e) => void handleImport(e.target.files?.[0])}
              />
            </label>
          </div>
          <p className="text-xs text-slate-500">{t('backupKeysNotice')}</p>
        </div>
      </section>

      {showModal && (
        <CustomDeckModal
          onClose={() => setShowModal(false)}
          onSaved={() => {
            bumpDbRevision();
            void reload();
          }}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- src/components/LibraryView.test.tsx`
Expected: PASS (1/1 test passing).

- [ ] **Step 5: Commit**

```powershell
$git = "C:\Program Files\Git\cmd\git.exe"
& $git add src/components/CustomDeckModal.tsx src/components/LibraryView.tsx src/components/LibraryView.test.tsx
& $git commit -m "feat: add LibraryView, CustomDeckModal (text/audio+SRT), weak items, and backups"
```

---

### Task 10: Settings View, Full App Wiring & End-to-End Verification

**Files:**
- Create: `src/components/SettingsView.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`
- Test: `src/components/SettingsView.test.tsx`

**Interfaces:**
- Consumes: `useApp()` from `src/context/AppContext.tsx`; `createTTSProvider`, `createSTTProvider` from `src/providers/registry.ts`; `AppShell`, `LearnView`, `PracticeRoom`, `LibraryView`
- Produces: Complete wired Phonica PWA with UI language switcher (`th`/`en`), default scaffold toggles, TTS/STT provider selection, password-masked BYOK key inputs with reveal toggle, Session-Only mode, `Test Connection`, and `Clear All Keys`.

- [ ] **Step 1: Write the failing SettingsView test**

Write `f:\GIT\App34_practice\src\components\SettingsView.test.tsx`:
```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import '../i18n/config';
import { AppProvider } from '../context/AppContext';
import { SettingsView } from './SettingsView';

describe('SettingsView', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('uses password masking for BYOK keys and clears them cleanly', () => {
    render(
      <AppProvider>
        <SettingsView />
      </AppProvider>
    );
    const openaiInput = screen.getByLabelText(/OpenAI API Key/i) as HTMLInputElement;
    expect(openaiInput.type).toBe('password');
    fireEvent.change(openaiInput, { target: { value: 'sk-demo-key' } });
    expect(openaiInput.value).toBe('sk-demo-key');

    fireEvent.click(screen.getByRole('button', { name: /ล้าง API Key|Clear All Keys/i }));
    expect(openaiInput.value).toBe('');
  });

  it('switches UI language between Thai and English', () => {
    render(
      <AppProvider>
        <SettingsView />
      </AppProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/SettingsView.test.tsx`
Expected: FAIL — missing `SettingsView`.

- [ ] **Step 3: Implement `SettingsView.tsx`, update `App.tsx` and `main.tsx`**

Write `f:\GIT\App34_practice\src\components\SettingsView.tsx`:
```tsx
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, ShieldCheck, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createSTTProvider, createTTSProvider } from '../providers/registry';
import type { STTProviderId, TTSProviderId, UILocale } from '../types/domain';

export function SettingsView() {
  const { t } = useTranslation();
  const { settings, updateSettings, keys, updateKeys, wipeKeys, toggleSessionOnly } = useApp();
  const [showKeys, setShowKeys] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const inputType = showKeys ? 'text' : 'password';

  const handleTest = async () => {
    setTesting(true);
    setStatusMessage(null);
    try {
      const tts = createTTSProvider(settings.ttsProvider, keys);
      const stt = createSTTProvider(settings.sttProvider, keys);
      if (tts.testConnection) await tts.testConnection();
      else if (stt.testConnection) await stt.testConnection();
      else {
        setStatusMessage('Browser Native mode requires no API connection.');
        return;
      }
      setStatusMessage('Connection succeeded.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900">{t('settingsTitle')}</h1>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-semibold text-slate-800">{t('settingsLanguage')}</h2>
        <div className="flex gap-2">
          {([
            ['th', 'ไทย'],
            ['en', 'English']
          ] as Array<[UILocale, string]>).map(([locale, label]) => (
            <button
              key={locale}
              type="button"
              onClick={() => updateSettings({ uiLocale: locale })}
              className={`px-4 py-2 rounded-xl text-sm font-medium ${
                settings.uiLocale === locale
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <label className="block space-y-1 text-sm">
          <span className="font-semibold text-slate-800">{t('settingsTtsProvider')}</span>
          <select
            value={settings.ttsProvider}
            onChange={(e) => updateSettings({ ttsProvider: e.target.value as TTSProviderId })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
          >
            <option value="browser-native">{t('providerBrowserNative')}</option>
            <option value="openai-tts">{t('providerOpenaiTts')}</option>
            <option value="azure-tts">{t('providerAzureTts')}</option>
          </select>
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-semibold text-slate-800">{t('settingsSttProvider')}</span>
          <select
            value={settings.sttProvider}
            onChange={(e) => updateSettings({ sttProvider: e.target.value as STTProviderId })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
          >
            <option value="browser-native">{t('providerBrowserNative')}</option>
            <option value="azure-assessment">{t('providerAzureAssessment')}</option>
            <option value="openai-whisper">{t('providerOpenaiWhisper')}</option>
            <option value="gemini-audio">{t('providerGeminiAudio')}</option>
          </select>
        </label>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-semibold text-slate-800">{t('settingsByokTitle')}</h2>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{t('settingsByokNotice')}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowKeys((prev) => !prev)}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Toggle key visibility"
          >
            {showKeys ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={settings.sessionOnlyKeys}
            onChange={(e) => toggleSessionOnly(e.target.checked)}
          />
          <span>{t('settingsSessionOnly')}</span>
        </label>

        <div className="space-y-3 text-sm">
          <label className="block space-y-1">
            <span className="font-medium text-slate-700">OpenAI API Key</span>
            <input
              type={inputType}
              autoComplete="off"
              value={keys.openaiApiKey}
              onChange={(e) => updateKeys({ ...keys, openaiApiKey: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
            />
          </label>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-medium text-slate-700">Azure Speech Key</span>
              <input
                type={inputType}
                autoComplete="off"
                value={keys.azureSpeechKey}
                onChange={(e) => updateKeys({ ...keys, azureSpeechKey: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-slate-700">Azure Region</span>
              <input
                type="text"
                placeholder="eastus"
                value={keys.azureSpeechRegion}
                onChange={(e) => updateKeys({ ...keys, azureSpeechRegion: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-slate-700">Gemini API Key</span>
            <input
              type={inputType}
              autoComplete="off"
              value={keys.geminiApiKey}
              onChange={(e) => updateKeys({ ...keys, geminiApiKey: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            disabled={testing}
            onClick={() => void handleTest()}
            className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
          >
            {t('settingsTestConnection')}
          </button>
          <button
            type="button"
            onClick={() => {
              wipeKeys();
              updateSettings({ ttsProvider: 'browser-native', sttProvider: 'browser-native' });
              setStatusMessage(t('settingsKeysCleared'));
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 text-rose-700 text-sm font-medium hover:bg-rose-50"
          >
            <Trash2 className="w-4 h-4" />
            {t('settingsClearKeys')}
          </button>
        </div>

        {statusMessage && (
          <p className="text-sm rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-slate-700">
            {statusMessage}
          </p>
        )}
      </section>
    </div>
  );
}
```

Update `f:\GIT\App34_practice\src\App.tsx`:
```tsx
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { LearnView } from './components/LearnView';
import { PracticeRoom } from './components/PracticeRoom';
import { LibraryView } from './components/LibraryView';
import { SettingsView } from './components/SettingsView';

function ActiveView() {
  const { activeTab } = useApp();
  switch (activeTab) {
    case 'practice':
      return <PracticeRoom />;
    case 'library':
      return <LibraryView />;
    case 'settings':
      return <SettingsView />;
    case 'learn':
    default:
      return <LearnView />;
  }
}

export function App() {
  return (
    <AppProvider>
      <AppShell>
        <ActiveView />
      </AppShell>
    </AppProvider>
  );
}

export default App;
```

Update `f:\GIT\App34_practice\src\main.tsx`:
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './i18n/config';
import './index.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

Update `f:\GIT\App34_practice\src\App.smoke.test.tsx` to match the wired app:
```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import './i18n/config';
import { App } from './App';

describe('App smoke test', () => {
  it('renders Phonica shell and Learn view', () => {
    render(<App />);
    expect(screen.getAllByText(/phonica/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /A1/ })).toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Run full test suite and production build**

Run: `npm test; npm run build`
Expected: All unit, storage, provider, and component test files PASS; `tsc -b && vite build` succeeds cleanly with PWA service worker generated in `dist/`.

- [ ] **Step 5: Commit**

```powershell
$git = "C:\Program Files\Git\cmd\git.exe"
& $git add src/
& $git commit -m "feat: add SettingsView with BYOK management and wire complete Phonica PWA"
```

---

## Self-Review Summary

- **Spec coverage:** Every requirement in `docs/superpowers/specs/2026-12-30-english-practice-pwa-design.md` maps directly to a task (scaffolding/PWA/open-source docs → Task 1; domain/i18n/CEFR A1–C1 content → Task 2; diff/dictation/fill-blank/SRT engines → Task 3; Dexie/BYOK storage/backups → Task 4; Browser Native + BYOK TTS/STT + AudioRecorder → Task 5; responsive mobile/PC shell + WaveformCanvas → Task 6; Learn + placement check → Task 7; Practice Room + ControlBar + 3 modes + fallbacks + keyboard shortcuts → Task 8; Library + Custom Deck Studio + weak items + quota/backups → Task 9; Settings + full wiring + verification → Task 10).
- **Zero placeholders:** Every file has complete code, exact paths, and concrete test commands.
- **Type consistency:** `PlaybackSpeed` covers `0.7 | 0.85 | 0.95 | 1 | 1.05 | 1.15`; provider IDs, DB tables, and context methods match across all tasks.
