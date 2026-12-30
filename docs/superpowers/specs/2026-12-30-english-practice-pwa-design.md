# Design Specification: Phonica — Open-Source Local-First English Pronunciation & Listening PWA

- **Date:** 2026-12-30
- **Project Name:** Phonica (`https://github.com/theoris/phonica`)
- **Status:** Draft — Ready for User Review
- **Architecture:** Pure Client-Side Progressive Web App (Approach 1)

---

## 1. Overview & Goals

This project is an **open-source, local-first, responsive Progressive Web App (PWA)** for solo multi-level English **pronunciation** and **listening** practice on both mobile and PC browsers.

### Core Goals
1. **Zero-cost default (Browser Native):** Usable immediately upon opening the web app with no server, account, or paid API required. Uses `window.speechSynthesis`, `SpeechRecognition`, and `MediaRecorder`.
2. **Optional BYOK upgrade (Bring Your Own Key):** Users can optionally enter their own API keys in Settings (Azure Speech, OpenAI, or Gemini) to unlock natural neural voices and phoneme-level or AI-guided pronunciation feedback.
3. **Local-first privacy:** All personal practice history, scores, custom lesson decks, uploaded audio files, and recorded voice clips remain strictly on the user's device (`IndexedDB` / `localStorage`) with JSON/ZIP export and import backups. No central backend database is used.
4. **Flexible multi-level practice:** Supports CEFR levels `A1` through `C1` with independent practice modes (**Combined Step-by-Step**, **Listening-Only**, **Pronunciation-Only**) and user-controlled display toggles (`Text`, `IPA & Linking`, `Translation: TH / EN / OFF`, `Tips`).
5. **English-core with i18n-ready architecture:** Core learning content is English. Thai is the initial target learner language (`th`), while UI strings, lesson translations, and pronunciation tips are strictly keyed by locale so additional learner languages can be added without refactoring application code.
6. **Open-source friendly:** Pure static build deployable for free on GitHub Pages or Cloudflare Pages, with clean modular schemas for community contributions.

### Non-Goals (Out of Scope for Initial Version)
- User authentication, accounts, cloud sync servers, or leaderboards.
- Central proxy server for forwarding BYOK API keys.
- Embedded in-browser WebGPU/WASM AI models (Whisper.wasm / Kokoro TTS) in v1 — the provider abstraction leaves room to add them later without UI changes.
- Multi-user real-time voice chat or roleplay tutoring servers.

---

## 2. Architecture & Technology Stack

### 2.1 Technology Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS
- **PWA Support:** `vite-plugin-pwa` (installable on iOS/Android/Desktop, offline app shell caching)
- **Local Database:** `IndexedDB` via `Dexie.js` (plus `localStorage` for lightweight UI preferences and optional session-only key handling via `sessionStorage`)
- **Internationalization:** `i18next` + `react-i18next` (`src/locales/en.json`, `src/locales/th.json`)
- **Backup Packaging:** JSON export/import for metadata/decks/progress, ZIP export/import (`jszip`) when including binary audio blobs
- **Testing:** Vitest + React Testing Library + `fake-indexeddb`

### 2.2 Four-Layer System Architecture

The application is split into four decoupled layers with clear boundaries:

```text
┌────────────────────────────────────────────────────────────────────┐
│ 1. UI & Practice Engine Layer                                      │
│    Learn │ Practice Room │ My Library │ Settings                   │
│    Responsive Mobile Bottom Tabs & PC Sidebar + Keyboard Shortcuts │
└──────────────────────────────┬─────────────────────────────────────┘
                               │
         ┌─────────────────────┼─────────────────────┐
         ▼                     ▼                     ▼
┌──────────────────┐ ┌───────────────────┐ ┌─────────────────────────┐
│ 2. Speech & Audio│ │ 3. Local-First    │ │ 4. Content & i18n Layer │
│    Providers     │ │    Storage Layer  │ │    i18next Locales      │
│  - TTSProvider   │ │  - Dexie.js DB    │ │  - CEFR JSON Lessons    │
│  - STTAssessment │ │  - Settings Store │ │  - Translation & Tips   │
│  - AudioRecorder │ │  - Backup/Export  │ │    keyed by locale      │
└──────────────────┘ └───────────────────┘ └─────────────────────────┘
```

#### Layer 1: UI & Practice Engine
Four primary views:
- **Learn:** Level selector (`A1`–`C1`), optional Quick Placement Check, category filter (Daily Life, Work, Phonetics Focus), mode picker (`Combined`, `Listening-Only`, `Pronunciation-Only`), progress bars, and "Continue" shortcut.
- **Practice Room:** Distraction-free session view featuring:
  - Top **Control Bar** with toggles (`Text`, `IPA & Linking`, `Translation: TH/EN/OFF`, `Tips`), playback speed (`0.7x`, `0.85x`, `1.0x`, `1.15x`), accent (`en-US`, `en-GB`, `en-AU`), and quick mode switcher.
  - Center **Stage** displaying the prompt card, listening controls, dictation input / fill-in-the-blank / comprehension question, word-level diff feedback, and dual audio waveform comparison (reference vs. user recording).
  - Bottom **Action Bar** (thumb-friendly on mobile): `Play Original`, large center `Record / Stop`, `Play My Voice`, and `Next / Retry`.
  - PC Keyboard Shortcuts: `Space` (play original), `R` (start/stop recording), `P` (play my voice), `H` (toggle hint/translation), `N` / `ArrowRight` (next item), `ArrowLeft` (previous item).
- **My Library:** Custom Deck Studio (paste text or upload local audio + SRT/script), practice history, weak-item review queue (items frequently missed or mispronounced), storage usage indicator, recording cleanup controls, and Export/Import backup actions.
- **Settings:** UI language (`th` / `en`), default scaffold preferences, Speech Engine selection (TTS & Assessment providers), BYOK API key management (with password masking, optional session-only mode, `Test Connection` button, and `Clear Keys` action).

Responsive navigation uses a **Bottom Tab Bar** on mobile viewports (`< 768px`) and a **Left Sidebar** on desktop viewports (`>= 768px`).

#### Layer 2: Pluggable Speech & Audio Abstraction Layer
All speech synthesis, speech recognition, pronunciation scoring, and microphone recording go through TypeScript interfaces so UI components never depend directly on a specific API vendor:

1. **`TTSProvider`**
   - Responsibilities: Synthesize English text (or play uploaded local audio blob when a lesson item has one), expose available voices filtered by accent (`en-US`, `en-GB`, `en-AU`), support rate (`0.7`–`1.15`), and cancel playback cleanly.
   - Implementations:
     - `BrowserNativeTTSProvider` (Default, free): Uses `window.speechSynthesis` with a voice-ranking helper that selects the highest-quality available English voice matching the requested accent.
     - `OpenAITTSProvider` (Optional BYOK): Calls OpenAI TTS (`tts-1`), caches audio blobs locally in `IndexedDB` to avoid duplicate API charges.
     - `AzureTTSProvider` (Optional BYOK): Calls Azure Speech REST TTS with neural English voices (`en-US`, `en-GB`, `en-AU`).
2. **`STTAssessmentProvider`**
   - Responsibilities: Report capability (`available`, `supportsPhonemes`, `supportsTextFeedback`), evaluate spoken audio against a target sentence, and return structured results: normalized transcript, overall score (`0–100`), per-word statuses (`correct` | `substituted` | `omitted` | `inserted`), optional phoneme-level scores, and optional localized feedback tip.
   - Implementations:
     - `BrowserNativeSTTProvider` (Default, free): Uses `SpeechRecognition` / `webkitSpeechRecognition` paired with a deterministic word-level diff engine (case/punctuation/contraction normalization).
     - `AzureAssessmentProvider` (Optional BYOK): Calls Azure Speech Pronunciation Assessment API for Accuracy, Fluency, Completeness, and phoneme-level scores.
     - `OpenAIWhisperProvider` (Optional BYOK): Sends recorded audio to OpenAI `whisper-1` for cross-browser transcription, then runs the same deterministic word-level diff engine.
     - `GeminiAudioProvider` (Optional BYOK): Sends recorded audio and target text to Gemini multimodal audio API to generate targeted pronunciation coaching in the user's selected locale (`th` or `en`).
3. **`AudioRecorderService`**
   - Uses `MediaRecorder` + Web Audio API `AnalyserNode` to record user speech as a local `Blob`, generate live/static waveform peak arrays, and play back user recordings alongside reference audio regardless of whether `SpeechRecognition` is supported.
4. **Future Extensibility:** Because all providers conform to these interfaces, a future `LocalAIProvider` (e.g. WebGPU/WASM Whisper or Kokoro TTS) can be registered in the provider registry without changing Practice Room or Library UI code.

#### Layer 3: Local-First Storage Layer
- **`Dexie.js` (`IndexedDB`) Tables:**
  - `lessons` (custom/user-imported lesson items; built-in lessons remain bundled static JSON modules)
  - `decks` (metadata for user-created Custom Decks, including source type: `text` or `audio`)
  - `mediaAssets` (local audio `Blob` records for uploaded `.mp3/.wav` files, cached BYOK TTS audio, and user voice recordings, tagged with `kind`, `byteSize`, and `createdAt` for quota management and selective cleanup)
  - `attempts` (practice attempt logs: `itemId`, `deckId`, `mode`, `providerId`, `score`, `wordStatuses`, `dictationAccuracy`, `timestamp`)
  - `weakItems` (aggregated per-item mastery and error counts to power the "Needs Practice" review list)
- **Settings & Key Storage:**
  - Non-sensitive settings (UI locale, active level, default toggles, speed, accent, selected provider IDs) are stored in `localStorage`.
  - BYOK API keys default to `localStorage` inside the user's browser, with an explicit toggle for **Session-Only Mode** (`sessionStorage`) that clears keys when the tab closes. Keys are never included in exported backups unless the user explicitly opts out of scrubbing — by default, **backups never export API keys**.
- **Backup & Restore:**
  - Export/Import `.json` (settings, decks metadata, custom text lessons, attempts, weakItems).
  - Export/Import `.zip` (optional toggle to include uploaded audio blobs and/or user recordings).

#### Layer 4: Content & i18n Layer
- **UI Strings:** `i18next` JSON dictionaries (`src/locales/en.json`, `src/locales/th.json`). Adding a new UI language requires adding one locale JSON file and registering it in `src/i18n/config.ts`.
- **Lesson Content Schema:** Static modular JSON files organized by CEFR level (`src/content/a1.json` through `src/content/c1.json`). Each lesson item conforms to:

```json
{
  "id": "a2-daily-001",
  "level": "A2",
  "category": "Daily Conversation",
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
    "prompt": {
      "th": "ผู้พูดต้องการทราบอะไร?",
      "en": "What is the speaker asking for?"
    },
    "options": [
      { "id": "a", "text": { "th": "เวลาปัจจุบัน", "en": "The current time" } },
      { "id": "b", "text": { "th": "ตารางเวลารถไฟ", "en": "The train schedule" } }
    ],
    "answerId": "a"
  }
}
```

- **Translation Lookup Rule:** `translations.en` holds a plain-English paraphrase/explanation for learners avoiding native-language reliance. `translations.<locale>` holds the learner-language translation (starting with `th`). If a locale key is missing for a newly added language, the UI gracefully falls back to `translations.en`.

---

## 3. Learning Experience, Levels & Practice Modes

### 3.1 Five CEFR Levels with Smart Defaults
Users can switch levels freely at any time or take a brief Quick Placement Check (short listening + self-rating prompt) that recommends a starting level.

| Level | Label | Content Characteristics | Default Speed | Default Scaffolds |
| :--- | :--- | :--- | :---: | :--- |
| **A1** | Beginner | Core words, short phrases, basic vowels/consonants, simple final consonants | `0.85x` | Text ON, IPA ON, Translation TH, Tips ON |
| **A2** | Elementary | Everyday sentences, common linking sounds | `0.95x` | Text ON, IPA ON, Translation TH, Tips ON |
| **B1** | Intermediate | Longer sentences, workplace & travel dialogs, stress & intonation | `1.0x` | Text ON, IPA optional (Peek), Translation hidden (Peek), Tips ON |
| **B2** | Upper-Intermediate | Idioms, natural reductions (`wanna`, `gonna`), connected speech | `1.0x` | Text hidden in Listening mode, Translation hidden (Peek), Tips Peek |
| **C1** | Advanced | Short articles, presentations, nuance, natural native cadence | `1.05x` | All scaffolds hidden by default (reveal on demand) |

### 3.2 Always-Accessible Practice Control Bar
Every default above can be overridden live inside the Practice Room:
- **Text:** `Show` / `Hide` (Blind Listening)
- **IPA & Linking:** `Show` / `Hide` (`ipa` and `linkedText`)
- **Translation:** `TH` (Thai) / `EN` (English paraphrase) / `OFF` (extensible to any loaded learner locale)
- **Tips:** `Show` / `Hide` (common pronunciation & listening pitfalls: `final-consonants`, `linking-sounds`, `consonant-clusters`, `reductions`, `stress-intonation`)
- **Speed:** `0.7x` / `0.85x` / `1.0x` / `1.15x`
- **Accent:** `en-US` / `en-GB` / `en-AU`

### 3.3 Three Practice Modes
1. **Combined Step-by-Step (Default):**
   - Step 1 (**Listen**): Play reference audio (respects current `Text` visibility).
   - Step 2 (**Notice**): Review `IPA`, `linkedText`, and pronunciation/listening `Tips`.
   - Step 3 (**Speak**): Record voice → view word-level diff highlights (green = match, amber = substituted, red = omitted) + waveform comparison + playback of own voice vs. original.
   - Step 4 (**Next / Retry**): Repeat until satisfied or advance; attempt is saved locally.
2. **Listening-Only Mode:**
   - **Dictation:** Hide target text → listen → type heard sentence → per-word diff check with a "Reveal Next Word" hint button.
   - **Fill-in-the-Blank:** Masks targeted weak-spot words (linking words, weak forms, final `-s/-ed` endings) for focused listening.
   - **Comprehension / Passive Loop:** Multiple-choice question check (`listeningQuestion`) or hands-free sequential audio loop mode for ear training.
3. **Pronunciation-Only Mode:**
   - **Focused Phonetic Drills:** Filterable decks targeting tricky sounds (`th`, `r/l`, `v/w`, final `-t/-d/-s`, consonant clusters).
   - **Shadowing Mode:** Plays reference audio followed by a configurable pause (or simultaneous playback), records user speech, and renders aligned waveforms for rhythm/timing comparison.

### 3.4 Custom Content Studio (Local-First)
Inside **My Library**, users can create custom decks stored purely in `IndexedDB`:
1. **Paste Text / Sentences:** User pastes English text; the studio auto-splits it into sentence items. If a BYOK text/audio provider is configured, an optional **"Auto-Generate IPA, Translation & Tips"** button enriches items via API (never required for manual creation).
2. **Upload Local Audio + SRT / Transcript:** User selects a local `.mp3`/`.wav` file and pairs it with either an `.srt` subtitle file or plain transcript lines. An SRT parser splits timestamps into replayable sentence segments stored in `mediaAssets` and `lessons` for Listening, Dictation, and Shadowing practice without uploading files anywhere.

---

## 4. Browser Compatibility, Error Handling & Security

### 4.1 Graceful Degradation & Error Handling
- **Missing `SpeechRecognition` (e.g. Firefox or unsupported iOS Safari versions):**
  - Displays a non-blocking informational banner explaining that automatic browser speech checking is unavailable.
  - Automatically switches assessment to **Self-Assessment Mode**: `MediaRecorder` still records and displays the user's waveform beside the reference audio so the user can listen, compare, and self-mark (`Got it` / `Practice again`).
  - Offers a direct link to Settings for optional BYOK providers (OpenAI Whisper, Azure, Gemini) that work across all browsers.
- **Microphone Permission Denied (`NotAllowedError`) or Insecure Context (non-HTTPS):**
  - Shows clear browser-specific instructions to allow microphone access or use HTTPS / `localhost`.
  - Keeps **Listening-Only Mode** completely usable without a microphone.
- **BYOK API Errors (`401` Unauthorized, `429` Rate Limit, Network Offline, CORS rejection):**
  - Translates failures into concise, actionable messages naming the provider and cause.
  - Includes a one-click **"Switch back to Browser Native (Free)"** recovery button so practice continues uninterrupted.
- **Storage Quota Warnings (`QuotaExceededError`):**
  - Monitors estimated usage via `navigator.storage.estimate()` and warns before limits are hit.
  - Provides one-click cleanup options (e.g. "Delete voice recordings older than 30 days" or "Clear cached TTS audio") while preserving all practice scores and custom text decks.

### 4.2 BYOK Security & Privacy
- API keys are stored strictly on the client (`localStorage` by default, or `sessionStorage` when Session-Only Mode is enabled).
- Key input fields use `type="password"` with reveal toggle and an immediate `Clear All Keys` button.
- No telemetry, analytics, or console logging ever reads or emits API keys or user audio.
- Exported backups exclude API keys by default.

### 4.3 Open-Source Repository Structure & Conventions
Planned repository documentation and layout:
- `README.md` (overview, quick start, free vs. BYOK setup, static deployment guide for GitHub Pages / Cloudflare Pages)
- `CONTRIBUTING.md` (how to add a new UI locale under `src/locales/`, how to add/validate CEFR lesson JSON under `src/content/`, how to implement a new `TTSProvider` or `STTAssessmentProvider`)
- `LICENSE` (MIT)
- Modular directories separating `src/providers/`, `src/db/`, `src/content/`, `src/locales/`, `src/engine/` (diff, dictation, SRT parser), and `src/components/`.

---

## 5. Testing Strategy

1. **Unit Tests (`Vitest`):**
   - **Word-level Diff & Scoring Engine:** Case insensitivity, punctuation stripping, common English contractions (`it's` vs. `it is`, `couldn't` vs. `could not`), omissions, substitutions, insertions, and empty transcripts.
   - **Dictation & Fill-in-the-Blank Checker:** Exact match, minor punctuation tolerance, word-hint reveal progression, blank selection targeting focus tags.
   - **SRT Parser:** Valid multi-line subtitles, timestamp parsing (`HH:MM:SS,mmm`), malformed/empty block resilience, UTF-8 text preservation.
   - **Provider Registry & Fallback:** Switching between Browser Native and mocked BYOK providers, fallback trigger on missing `SpeechRecognition` or rejected API response.
2. **Storage & Backup Tests (`fake-indexeddb`):**
   - CRUD operations for `decks`, `lessons`, `attempts`, `weakItems`, and `mediaAssets`.
   - Selective cleanup removing old recording blobs without deleting `attempts` or `weakItems`.
   - Export/Import round-trip verification ensuring API keys are excluded from backups.
3. **Component & Responsive UI Tests (`React Testing Library`):**
   - Control Bar toggles (`Text`, `IPA & Linking`, `Translation: TH/EN/OFF`, `Tips`) and CEFR default initialization.
   - Non-blocking fallback banner rendering when `SpeechRecognition` is absent.
   - Navigation layout adaptation between mobile Bottom Tab Bar and PC Sidebar, plus keyboard shortcut bindings.
