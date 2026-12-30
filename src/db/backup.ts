import JSZip from 'jszip';
import { db } from './database';
import { loadSettings, saveSettings } from './settingsStore';
import type {
  CustomDeck,
  LessonItem,
  MediaAsset,
  PracticeAttempt,
  UserSettings,
  WeakItem
} from '../types/domain';

interface BackupEnvelope {
  version: 1;
  exportedAt: string;
  settings: UserSettings;
  decks: CustomDeck[];
  lessons: LessonItem[];
  attempts: PracticeAttempt[];
  weakItems: WeakItem[];
  mediaMeta?: Array<Omit<MediaAsset, 'blob'> & { fileName: string }>;
}

async function buildEnvelope(): Promise<BackupEnvelope> {
  const [decks, lessons, attempts, weakItems] = await Promise.all([
    db.decks.toArray(),
    db.lessons.toArray(),
    db.attempts.toArray(),
    db.weakItems.toArray()
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    decks,
    lessons,
    attempts,
    weakItems
  };
}

export async function exportJsonBackup(): Promise<string> {
  const envelope = await buildEnvelope();
  return JSON.stringify(envelope, null, 2);
}

export async function exportZipBackup(includeAudio: boolean): Promise<Blob> {
  const zip = new JSZip();
  const envelope = await buildEnvelope();

  if (includeAudio) {
    const assets = await db.mediaAssets.toArray();
    const folder = zip.folder('media');
    envelope.mediaMeta = assets.map((asset) => {
      const ext = asset.mimeType.includes('mpeg') ? 'mp3' : asset.mimeType.includes('wav') ? 'wav' : 'webm';
      const fileName = `${asset.id}.${ext}`;
      folder?.file(fileName, asset.blob);
      return {
        id: asset.id,
        kind: asset.kind,
        mimeType: asset.mimeType,
        byteSize: asset.byteSize,
        relatedItemId: asset.relatedItemId,
        createdAt: asset.createdAt,
        fileName
      };
    });
  }

  zip.file('backup.json', JSON.stringify(envelope, null, 2));
  return zip.generateAsync({ type: 'blob' });
}

export async function importJsonBackup(
  rawJson: string
): Promise<{ decks: number; lessons: number; attempts: number }> {
  const data = JSON.parse(rawJson) as BackupEnvelope;
  if (data.version !== 1) {
    throw new Error('Unsupported backup format version');
  }

  if (data.settings) {
    saveSettings(data.settings);
  }

  await db.transaction('rw', db.decks, db.lessons, db.attempts, db.weakItems, async () => {
    if (data.decks?.length) await db.decks.bulkPut(data.decks);
    if (data.lessons?.length) await db.lessons.bulkPut(data.lessons);
    if (data.attempts?.length) await db.attempts.bulkPut(data.attempts);
    if (data.weakItems?.length) await db.weakItems.bulkPut(data.weakItems);
  });

  return {
    decks: data.decks?.length ?? 0,
    lessons: data.lessons?.length ?? 0,
    attempts: data.attempts?.length ?? 0
  };
}

export async function importBackupPayload(
  file: File
): Promise<{ decks: number; lessons: number; attempts: number }> {
  if (file.name.toLowerCase().endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file);
    const jsonFile = zip.file('backup.json');
    if (!jsonFile) {
      throw new Error('Invalid ZIP backup: missing backup.json');
    }
    const rawJson = await jsonFile.async('string');
    const data = JSON.parse(rawJson) as BackupEnvelope;
    const result = await importJsonBackup(rawJson);

    if (data.mediaMeta?.length) {
      const assets: MediaAsset[] = [];
      for (const meta of data.mediaMeta) {
        const entry = zip.file(`media/${meta.fileName}`);
        if (!entry) continue;
        const blob = await entry.async('blob');
        assets.push({
          id: meta.id,
          kind: meta.kind,
          mimeType: meta.mimeType,
          byteSize: blob.size,
          relatedItemId: meta.relatedItemId,
          createdAt: meta.createdAt,
          blob: new Blob([blob], { type: meta.mimeType })
        });
      }
      if (assets.length > 0) await db.mediaAssets.bulkPut(assets);
    }
    return result;
  }

  const rawText = await file.text();
  return importJsonBackup(rawText);
}
