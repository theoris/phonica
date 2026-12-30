import mp1 from './mispronounced-1.json';
import mp2 from './mispronounced-2.json';
import mp3 from './mispronounced-3.json';
import ms1 from './misspelled-1.json';
import ms2 from './misspelled-2.json';
import ms3 from './misspelled-3.json';
import type { MispronouncedWord, MisspelledWord, PracticeOrder } from '../types/domain';

export const MISPRONOUNCED_WORDS: MispronouncedWord[] = [
  ...(mp1 as MispronouncedWord[]),
  ...(mp2 as MispronouncedWord[]),
  ...(mp3 as MispronouncedWord[])
];

export const MISSPELLED_WORDS: MisspelledWord[] = [
  ...(ms1 as MisspelledWord[]),
  ...(ms2 as MisspelledWord[]),
  ...(ms3 as MisspelledWord[])
];

export function orderByIdOrRandom<T extends { id: string }>(
  items: T[],
  order: PracticeOrder,
  rng: () => number = Math.random
): T[] {
  const copy = [...items];
  if (order === 'sequential') {
    return copy.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  }
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
