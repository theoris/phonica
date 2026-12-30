const CONTRACTIONS: Record<string, string> = {
  "i'm": 'i am',
  "you're": 'you are',
  "we're": 'we are',
  "they're": 'they are',
  "he's": 'he is',
  "she's": 'she is',
  "it's": 'it is',
  "that's": 'that is',
  "what's": 'what is',
  "i've": 'i have',
  "we've": 'we have',
  "you've": 'you have',
  "they've": 'they have',
  "can't": 'cannot',
  "won't": 'will not',
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "shouldn't": 'should not',
  "wouldn't": 'would not',
  "couldn't": 'could not',
  "hadn't": 'had not',
  "let's": 'let us',
  'gonna': 'going to',
  'wanna': 'want to',
  'shoulda': 'should have',
  'woulda': 'would have',
  'coulda': 'could have',
  'lemme': 'let me'
};

export function normalizeText(input: string): string {
  const lowered = input
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/-/g, ' ');

  return lowered
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      const clean = token.replace(/^'+|'+$/g, '');
      return CONTRACTIONS[clean] ?? clean;
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeWords(input: string): string[] {
  const normalized = normalizeText(input);
  return normalized ? normalized.split(' ') : [];
}

export function splitSentences(rawText: string): string[] {
  return rawText
    .split(/\r?\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
}
