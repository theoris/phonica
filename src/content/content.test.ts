import { describe, expect, it } from 'vitest';
import { BUILTIN_LESSONS, getBuiltInLessonsByLevel, resolveLocalizedText } from './index';
import { ALL_FOCUS_TAGS, ALL_LEVELS, LEVEL_DEFAULTS } from './levels';
import i18n from '../i18n/config';

describe('content and i18n', () => {
  it('defines defaults for all five CEFR levels A1-C1', () => {
    expect(ALL_LEVELS).toEqual(['A1', 'A2', 'B1', 'B2', 'C1']);
    for (const level of ALL_LEVELS) {
      expect(LEVEL_DEFAULTS[level].defaultSpeed).toBeGreaterThanOrEqual(0.7);
      expect(LEVEL_DEFAULTS[level].defaultSpeed).toBeLessThanOrEqual(1.15);
    }
  });

  it('provides at least 50 unique valid lessons per CEFR level with en/th translations and tips', () => {
    const ids = new Set<string>();
    const texts = new Set<string>();
    const validTags = new Set(ALL_FOCUS_TAGS);

    for (const level of ALL_LEVELS) {
      const items = getBuiltInLessonsByLevel(level);
      expect(items.length).toBeGreaterThanOrEqual(50);
      for (const item of items) {
        expect(ids.has(item.id)).toBe(false);
        ids.add(item.id);
        const normText = item.text.toLowerCase().trim();
        expect(texts.has(normText)).toBe(false);
        texts.add(normText);
        expect(item.text.trim().length).toBeGreaterThan(0);
        expect(item.ipa.startsWith('/')).toBe(true);
        expect(item.translations.en.trim().length).toBeGreaterThan(0);
        expect((item.translations.th ?? '').trim().length).toBeGreaterThan(0);
        expect(item.tips.en.trim().length).toBeGreaterThan(0);
        expect((item.tips.th ?? '').trim().length).toBeGreaterThan(0);
        expect(item.focusTags.length).toBeGreaterThan(0);
        for (const tag of item.focusTags) {
          expect(validTags.has(tag)).toBe(true);
        }
        if (item.listeningQuestion) {
          expect(item.listeningQuestion.options.some((o) => o.id === item.listeningQuestion?.answerId)).toBe(true);
        }
      }
    }
    expect(BUILTIN_LESSONS.length).toBeGreaterThanOrEqual(250);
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
