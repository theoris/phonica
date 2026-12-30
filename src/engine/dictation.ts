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
  let matched = 0;
  while (
    matched < targetWords.length &&
    matched < typedWords.length &&
    normalizeText(typedWords[matched]) === normalizeText(targetWords[matched])
  ) {
    matched += 1;
  }
  if (matched >= targetWords.length) {
    return targetWords.join(' ');
  }
  return targetWords.slice(0, matched + 1).join(' ');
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
