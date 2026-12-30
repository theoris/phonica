import Dexie, { type Table } from 'dexie';
import type {
  CustomDeck,
  LessonItem,
  MediaAsset,
  MediaAssetKind,
  PracticeAttempt,
  WeakItem
} from '../types/domain';

export class PhonicaDB extends Dexie {
  decks!: Table<CustomDeck, string>;
  lessons!: Table<LessonItem, string>;
  mediaAssets!: Table<MediaAsset, string>;
  attempts!: Table<PracticeAttempt, number>;
  weakItems!: Table<WeakItem, string>;

  constructor() {
    super('PhonicaDB');
    this.version(1).stores({
      decks: 'id, level, sourceType, createdAt',
      lessons: 'id, deckId, level, mediaAssetId',
      mediaAssets: 'id, kind, relatedItemId, createdAt',
      attempts: '++id, itemId, deckId, level, mode, timestamp',
      weakItems: 'itemId, level, errorCount, lastPracticedAt'
    });
  }
}

export const db = new PhonicaDB();

export async function recordAttempt(attempt: Omit<PracticeAttempt, 'id'>): Promise<number> {
  return db.transaction('rw', db.attempts, db.weakItems, async () => {
    const id = await db.attempts.add(attempt);
    const existing = await db.weakItems.get(attempt.itemId);
    const isWeak = attempt.score < 80;
    const next: WeakItem = {
      itemId: attempt.itemId,
      level: attempt.level,
      attempts: (existing?.attempts ?? 0) + 1,
      errorCount: (existing?.errorCount ?? 0) + (isWeak ? 1 : 0),
      lastScore: attempt.score,
      lastPracticedAt: attempt.timestamp
    };
    if (isWeak || existing) {
      await db.weakItems.put(next);
    }
    return id;
  });
}

export async function getWeakItems(): Promise<WeakItem[]> {
  const items = await db.weakItems.toArray();
  return items
    .filter((item) => item.errorCount > 0 && item.lastScore < 85)
    .sort((a, b) => b.errorCount - a.errorCount || a.lastScore - b.lastScore);
}

export async function deleteDeckCascade(deckId: string): Promise<void> {
  await db.transaction('rw', db.decks, db.lessons, db.mediaAssets, async () => {
    const deckLessons = await db.lessons.where('deckId').equals(deckId).toArray();
    const assetIds = deckLessons
      .map((l) => l.mediaAssetId)
      .filter((id): id is string => Boolean(id));
    await db.lessons.where('deckId').equals(deckId).delete();
    if (assetIds.length > 0) {
      await db.mediaAssets.bulkDelete(assetIds);
    }
    await db.decks.delete(deckId);
  });
}

export async function cleanupOldMedia(kind: MediaAssetKind, olderThanMs: number): Promise<number> {
  const cutoff = Date.now() - olderThanMs;
  const targets = await db.mediaAssets
    .where('kind')
    .equals(kind)
    .filter((asset) => olderThanMs === 0 || asset.createdAt < cutoff)
    .primaryKeys();
  if (targets.length > 0) {
    await db.mediaAssets.bulkDelete(targets);
  }
  return targets.length;
}

export async function getStorageBreakdown(): Promise<{
  recordingsBytes: number;
  ttsCacheBytes: number;
  uploadedBytes: number;
  totalBytes: number;
}> {
  const assets = await db.mediaAssets.toArray();
  let recordingsBytes = 0;
  let ttsCacheBytes = 0;
  let uploadedBytes = 0;
  for (const a of assets) {
    if (a.kind === 'user-recording') recordingsBytes += a.byteSize;
    else if (a.kind === 'tts-cache') ttsCacheBytes += a.byteSize;
    else if (a.kind === 'uploaded-audio') uploadedBytes += a.byteSize;
  }
  return {
    recordingsBytes,
    ttsCacheBytes,
    uploadedBytes,
    totalBytes: recordingsBytes + ttsCacheBytes + uploadedBytes
  };
}
