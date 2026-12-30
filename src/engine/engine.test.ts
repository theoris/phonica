import { describe, expect, it } from 'vitest';
import { normalizeText, splitSentences, tokenizeWords } from './normalize';
import { computeWordDiff } from './wordDiff';
import { buildFillBlankPrompt, checkDictation, getNextHintWord } from './dictation';
import { parseSrt } from './srtParser';
import { orderLessons } from './lessonOrder';
import type { LessonItem } from '../types/domain';

describe('normalize and sentence splitting', () => {
  it('strips punctuation, lowercases, and expands common contractions', () => {
    expect(normalizeText("It's couldn't, right?")).toBe('it is could not right');
    expect(normalizeText("'it's'")).toBe('it is');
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
    expect(res.score).toBe(40);
    expect(res.score).toBeLessThan(100);
    expect(res.score).toBeGreaterThan(0);

    const extra = computeWordDiff('hello world', 'hello world extra');
    expect(extra.score).toBeLessThan(100);
    expect(extra.score).toBe(67);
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
    expect(getNextHintWord('Could you tell me', 'Wrong')).toBe('Could');
    expect(getNextHintWord('Could you tell me', 'Could wrong')).toBe('Could you');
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

  it('handles lone CR line endings and whitespace-only blank lines', () => {
    const sample = "1\r00:00:01,000 --> 00:00:02,000\rFirst line\r   \r2\r00:00:02,500 --> 00:00:03,500\rSecond line";
    expect(parseSrt(sample)).toEqual([
      { index: 1, startTimeSec: 1, endTimeSec: 2, text: 'First line' },
      { index: 2, startTimeSec: 2.5, endTimeSec: 3.5, text: 'Second line' }
    ]);
  });
});

describe('orderLessons', () => {
  const makeItem = (id: string) => ({ id } as LessonItem);

  it('sorts naturally by ID in sequential mode without mutating input', () => {
    const input = [makeItem('a1-10'), makeItem('a1-2'), makeItem('a1-1')];
    const result = orderLessons(input, 'sequential');
    expect(result.map((i) => i.id)).toEqual(['a1-1', 'a1-2', 'a1-10']);
    expect(input.map((i) => i.id)).toEqual(['a1-10', 'a1-2', 'a1-1']);
  });

  it('shuffles deterministically with Fisher-Yates in random mode', () => {
    const input = [makeItem('a1-1'), makeItem('a1-2'), makeItem('a1-3'), makeItem('a1-4')];
    const seq = [0.9, 0.1, 0.5];
    let idx = 0;
    const result = orderLessons(input, 'random', () => seq[idx++ % seq.length]);
    expect(result.map((i) => i.id)).toEqual(['a1-3', 'a1-2', 'a1-1', 'a1-4']);
    expect(input.map((i) => i.id)).toEqual(['a1-1', 'a1-2', 'a1-3', 'a1-4']);
  });
});
