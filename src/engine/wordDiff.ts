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
  const insertedCount = raw.filter((item) => item.status === 'inserted').length;
  const score = Math.round((correctCount / (m + insertedCount)) * 100);
  return { wordStatuses: raw, score };
}
