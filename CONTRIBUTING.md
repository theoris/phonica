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
