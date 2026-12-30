import JSZip from 'jszip';
import { db } from './database';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './settingsStore';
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

function validateBackupEnvelope(data: unknown): BackupEnvelope {
  if (!data || typeof data !== 'object' || (data as { version?: unknown }).version !== 1) {
    throw new Error('Unsupported backup format version');
  }
  return data as BackupEnvelope;
}

function mergeImportedSettings(incoming: Partial<UserSettings>): UserSettings {
  const currentSessionOnly = loadSettings().sessionOnlyKeys;
  const incomingScaffolds =
    incoming.scaffolds && typeof incoming.scaffolds === 'object' ? incoming.scaffolds : {};
  return {
    ...DEFAULT_SETTINGS,
    ...incoming,
    scaffolds: {
      ...DEFAULT_SETTINGS.scaffolds,
      ...incomingScaffolds
    },
    sessionOnlyKeys: currentSessionOnly
  };
}

async function commitBackupData(
  data: BackupEnvelope,
  assets: MediaAsset[]
): Promise<{ decks: number; lessons: number; attempts: number }> {
  await db.transaction(
    'rw',
    db.decks,
    db.lessons,
    db.attempts,
    db.weakItems,
    db.mediaAssets,
    async () => {
      if (data.decks?.length) await db.decks.bulkPut(data.decks);
      if (data.lessons?.length) await db.lessons.bulkPut(data.lessons);
      if (data.attempts?.length) await db.attempts.bulkPut(data.attempts);
      if (data.weakItems?.length) await db.weakItems.bulkPut(data.weakItems);
      if (assets.length > 0) await db.mediaAssets.bulkPut(assets);
    }
  );

  if (data.settings && typeof data.settings === 'object') {
    saveSettings(mergeImportedSettings(data.settings));
  }

  return {
    decks: data.decks?.length ?? 0,
    lessons: data.lessons?.length ?? 0,
    attempts: data.attempts?.length ?? 0
  };
}

export async function exportZipBackup(includeAudio: boolean): Promise<Blob> {
  const zip = new JSZip();
  const envelope = await buildEnvelope();

  if (includeAudio) {
    const assets = await db.mediaAssets.toArray();
    const folder = zip.folder('media');
    const mediaMeta: Array<Omit<MediaAsset, 'blob'> & { fileName: string }> = [];
    for (let idx = 0; idx < assets.length; idx += 1) {
      const asset = assets[idx];
      const ext = asset.mimeType.includes('mpeg') ? 'mp3' : asset.mimeType.includes('wav') ? 'wav' : 'webm';
      const safeBase = asset.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
      const fileName = `${safeBase}-${idx}.${ext}`;
      const bytes = await asset.blob.arrayBuffer();
      folder?.file(fileName, bytes);
      mediaMeta.push({
        id: asset.id,
        kind: asset.kind,
        mimeType: asset.mimeType,
        byteSize: asset.byteSize,
        relatedItemId: asset.relatedItemId,
        createdAt: asset.createdAt,
        fileName
      });
    }
    envelope.mediaMeta = mediaMeta;
  }

  zip.file('backup.json', JSON.stringify(envelope, null, 2));
  return zip.generateAsync({ type: 'blob' });
}

export async function importJsonBackup(
  rawJson: string
): Promise<{ decks: number; lessons: number; attempts: number }> {
  const data = validateBackupEnvelope(JSON.parse(rawJson));
  return commitBackupData(data, []);
}

export async function importBackupPayload(
  file: File
): Promise<{ decks: number; lessons: number; attempts: number }> {
  if (file.name.toLowerCase().endsWith('.zip')) {
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const jsonFile = zip.file('backup.json');
    if (!jsonFile) {
      throw new Error('Invalid ZIP backup: missing backup.json');
    }
    const rawJson = await jsonFile.async('string');
    const data = validateBackupEnvelope(JSON.parse(rawJson));

    const assets: MediaAsset[] = [];
    if (data.mediaMeta?.length) {
      for (const meta of data.mediaMeta) {
        const entry = zip.file(`media/${meta.fileName}`);
        if (!entry) continue;
        const bytes = await entry.async('uint8array');
        const blob = new Blob([bytes.slice()], { type: meta.mimeType });
        assets.push({
          id: meta.id,
          kind: meta.kind,
          mimeType: meta.mimeType,
          byteSize: blob.size,
          relatedItemId: meta.relatedItemId,
          createdAt: meta.createdAt,
          blob
        });
      }
    }

    return commitBackupData(data, assets);
  }

  const rawText = await file.text();
  return importJsonBackup(rawText);
}
