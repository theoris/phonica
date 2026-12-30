import { describe, expect, it } from 'vitest';
import { MISPRONOUNCED_WORDS, MISSPELLED_WORDS } from './trickyWords';

describe('Tricky words datasets', () => {
  it('provides 150 unique commonly mispronounced words with valid fields', () => {
    expect(MISPRONOUNCED_WORDS.length).toBe(150);
    const ids = new Set<string>();
    const words = new Set<string>();
    for (const item of MISPRONOUNCED_WORDS) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      const key = item.word.toLowerCase().trim();
      expect(words.has(key)).toBe(false);
      words.add(key);
      expect(item.ipa.startsWith('/')).toBe(true);
      expect(item.commonWrong.en.trim().length).toBeGreaterThan(0);
      expect((item.commonWrong.th ?? '').trim().length).toBeGreaterThan(0);
      expect(item.meaning.en.trim().length).toBeGreaterThan(0);
      expect((item.meaning.th ?? '').trim().length).toBeGreaterThan(0);
      expect(item.tip.en.trim().length).toBeGreaterThan(0);
      expect((item.tip.th ?? '').trim().length).toBeGreaterThan(0);
      expect(item.example.trim().length).toBeGreaterThan(0);
    }
  });

  it('provides 150 unique commonly misspelled words with valid fields', () => {
    expect(MISSPELLED_WORDS.length).toBe(150);
    const ids = new Set<string>();
    const words = new Set<string>();
    for (const item of MISSPELLED_WORDS) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      const key = item.word.toLowerCase().trim();
      expect(words.has(key)).toBe(false);
      words.add(key);
      expect(item.ipa.startsWith('/')).toBe(true);
      expect(item.commonWrong.length).toBeGreaterThanOrEqual(1);
      expect(item.trapHighlight.trim().length).toBeGreaterThan(0);
      expect(item.meaning.en.trim().length).toBeGreaterThan(0);
      expect((item.meaning.th ?? '').trim().length).toBeGreaterThan(0);
      expect(item.memoryTip.en.trim().length).toBeGreaterThan(0);
      expect((item.memoryTip.th ?? '').trim().length).toBeGreaterThan(0);
      expect(item.example.trim().length).toBeGreaterThan(0);
    }
  });
});
