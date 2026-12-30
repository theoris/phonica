import a1 from './a1.json';
import a2 from './a2.json';
import b1 from './b1.json';
import b2 from './b2.json';
import c1 from './c1.json';
import type { CEFRLevel, LessonItem, LocalizedText } from '../types/domain';

export const BUILTIN_LESSONS: LessonItem[] = [
  ...(a1 as LessonItem[]),
  ...(a2 as LessonItem[]),
  ...(b1 as LessonItem[]),
  ...(b2 as LessonItem[]),
  ...(c1 as LessonItem[])
];

export function getBuiltInLessonsByLevel(level: CEFRLevel): LessonItem[] {
  return BUILTIN_LESSONS.filter((item) => item.level === level);
}

export function resolveLocalizedText(map: LocalizedText | undefined, locale: string): string {
  if (!map || locale === 'off') return '';
  const exact = map[locale];
  if (exact && exact.trim().length > 0) return exact;
  return map.en ?? '';
}
