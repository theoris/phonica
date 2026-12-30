import type { LessonItem, PracticeOrder } from '../types/domain';

export function orderLessons(
  items: LessonItem[],
  order: PracticeOrder,
  rng: () => number = Math.random
): LessonItem[] {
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
