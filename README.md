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
