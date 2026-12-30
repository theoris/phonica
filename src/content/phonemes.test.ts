import { describe, expect, it } from 'vitest';
import { PHONEMES } from './phonemes';

describe('PHONEMES 44-symbol dictionary guide', () => {
  it('contains all 44 standard English IPA symbols with correct category counts', () => {
    expect(PHONEMES).toHaveLength(44);
    expect(PHONEMES.filter((p) => p.category === 'short-vowel')).toHaveLength(7);
    expect(PHONEMES.filter((p) => p.category === 'long-vowel')).toHaveLength(5);
    expect(PHONEMES.filter((p) => p.category === 'diphthong')).toHaveLength(8);
    expect(PHONEMES.filter((p) => p.category === 'consonant')).toHaveLength(24);
  });

  it('has unique IDs/symbols, bilingual guides, and 3 valid dictionary examples each', () => {
    const ids = new Set<string>();
    const symbols = new Set<string>();
    for (const entry of PHONEMES) {
      expect(ids.has(entry.id)).toBe(false);
      ids.add(entry.id);
      expect(symbols.has(entry.symbol)).toBe(false);
      symbols.add(entry.symbol);
      expect(entry.name.en.trim().length).toBeGreaterThan(0);
      expect((entry.name.th ?? '').trim().length).toBeGreaterThan(0);
      expect(entry.howTo.en.trim().length).toBeGreaterThan(0);
      expect((entry.howTo.th ?? '').trim().length).toBeGreaterThan(0);
      expect(entry.thaiMistake.en.trim().length).toBeGreaterThan(0);
      expect((entry.thaiMistake.th ?? '').trim().length).toBeGreaterThan(0);
      expect(entry.tongueX).toBeGreaterThanOrEqual(0);
      expect(entry.tongueX).toBeLessThanOrEqual(1);
      expect(entry.tongueY).toBeGreaterThanOrEqual(0);
      expect(entry.tongueY).toBeLessThanOrEqual(1);
      expect(entry.examples.length).toBeGreaterThanOrEqual(3);
      for (const ex of entry.examples) {
        expect(ex.ipa.startsWith('/')).toBe(true);
        expect(ex.meaning.en.trim().length).toBeGreaterThan(0);
        expect((ex.meaning.th ?? '').trim().length).toBeGreaterThan(0);
      }
    }
  });
});
