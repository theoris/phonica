import { beforeEach, describe, expect, it } from 'vitest';
import {
  cleanupOldMedia,
  db,
  deleteDeckCascade,
  getStorageBreakdown,
  getWeakItems,
  recordAttempt
} from './database';
import {
  clearBYOKKeys,
  loadBYOKKeys,
  loadSettings,
  saveBYOKKeys,
  saveSettings
} from './settingsStore';
import { exportJsonBackup, exportZipBackup, importBackupPayload, importJsonBackup } from './backup';

describe('Phonica local storage', () => {
  beforeEach(async () => {
    await db.decks.clear();
    await db.lessons.clear();
    await db.mediaAssets.clear();
    await db.attempts.clear();
    await db.weakItems.clear();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('records attempts and updates weakItems on low scores', async () => {
    await recordAttempt({
      itemId: 'a1-daily-001',
      level: 'A1',
      mode: 'combined',
      providerId: 'browser-native',
      score: 55,
      timestamp: Date.now()
    });
    const weak = await getWeakItems();
    expect(weak).toHaveLength(1);
    expect(weak[0].itemId).toBe('a1-daily-001');
    expect(weak[0].errorCount).toBe(1);
  });

  it('deletes old recordings selectively without removing attempts or weakItems', async () => {
    await recordAttempt({
      itemId: 'a1-daily-001',
      level: 'A1',
      mode: 'pronunciation',
      providerId: 'browser-native',
      score: 40,
      timestamp: Date.now()
    });
    await db.mediaAssets.add({
      id: 'old-rec',
      kind: 'user-recording',
      mimeType: 'audio/webm',
      blob: new Blob(['old-audio'], { type: 'audio/webm' }),
      byteSize: 9,
      createdAt: Date.now() - 40 * 24 * 60 * 60 * 1000
    });
    const removed = await cleanupOldMedia('user-recording', 30 * 24 * 60 * 60 * 1000);
    expect(removed).toBe(1);
    expect(await db.attempts.count()).toBe(1);
    expect(await db.weakItems.count()).toBe(1);
    expect((await getStorageBreakdown()).recordingsBytes).toBe(0);
  });

  it('cascades deck deletion to its lessons and audio assets', async () => {
    await db.decks.add({
      id: 'd1',
      title: 'My Deck',
      level: 'A2',
      sourceType: 'audio',
      itemCount: 1,
      createdAt: Date.now()
    });
    await db.mediaAssets.add({
      id: 'm1',
      kind: 'uploaded-audio',
      mimeType: 'audio/mpeg',
      blob: new Blob(['abc']),
      byteSize: 3,
      createdAt: Date.now()
    });
    await db.lessons.add({
      id: 'l1',
      deckId: 'd1',
      mediaAssetId: 'm1',
      level: 'A2',
      category: 'Custom',
      text: 'Test',
      ipa: '',
      linkedText: '',
      focusTags: ['linking-sounds'],
      translations: { en: 'Test' },
      tips: { en: 'Test' }
    });
    await deleteDeckCascade('d1');
    expect(await db.decks.count()).toBe(0);
    expect(await db.lessons.count()).toBe(0);
    expect(await db.mediaAssets.count()).toBe(0);
  });

  it('supports session-only BYOK key storage and clearing', () => {
    saveBYOKKeys(
      { openaiApiKey: 'sk-test', azureSpeechKey: '', azureSpeechRegion: '', geminiApiKey: '' },
      true
    );
    expect(localStorage.getItem('phonica.byokKeys')).toBeNull();
    expect(loadBYOKKeys(true).openaiApiKey).toBe('sk-test');
    clearBYOKKeys();
    expect(loadBYOKKeys(true).openaiApiKey).toBe('');
  });

  it('exports and imports JSON backups while excluding API keys', async () => {
    saveSettings({ ...loadSettings(), activeLevel: 'B2' });
    saveBYOKKeys(
      { openaiApiKey: 'sk-secret', azureSpeechKey: 'az-secret', azureSpeechRegion: 'eastus', geminiApiKey: 'gm-secret' },
      false
    );
    await db.decks.add({
      id: 'deck-export',
      title: 'Saved Deck',
      level: 'B2',
      sourceType: 'text',
      itemCount: 1,
      createdAt: 100
    });
    await db.lessons.add({
      id: 'lesson-export',
      deckId: 'deck-export',
      level: 'B2',
      category: 'Custom',
      text: 'Backup test.',
      ipa: '',
      linkedText: '',
      focusTags: ['final-consonants'],
      translations: { en: 'Backup test.' },
      tips: { en: '' }
    });

    const json = await exportJsonBackup();
    expect(json).not.toContain('sk-secret');
    expect(json).not.toContain('az-secret');
    expect(json).not.toContain('gm-secret');

    await db.decks.clear();
    await db.lessons.clear();
    const counts = await importJsonBackup(json);
    expect(counts.decks).toBe(1);
    expect(counts.lessons).toBe(1);
    expect(loadSettings().activeLevel).toBe('B2');
  });

  it('preserves current sessionOnlyKeys and rejects null/invalid backup payloads', async () => {
    saveSettings({ ...loadSettings(), sessionOnlyKeys: true, activeLevel: 'A1' });

    await expect(importJsonBackup('null')).rejects.toThrow(/Unsupported backup format version/i);
    await expect(importJsonBackup('{"version":2}')).rejects.toThrow(/Unsupported backup format version/i);

    const payload = JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: {
        activeLevel: 'C1',
        sessionOnlyKeys: false,
        scaffolds: { showText: false }
      },
      decks: [],
      lessons: [],
      attempts: [],
      weakItems: []
    });

    await importJsonBackup(payload);
    const merged = loadSettings();
    expect(merged.sessionOnlyKeys).toBe(true);
    expect(merged.activeLevel).toBe('C1');
    expect(merged.scaffolds.showText).toBe(false);
  });

  it('sanitizes unsafe ZIP entry filenames while preserving asset IDs on restore', async () => {
    // Use node:buffer Blob/File because jsdom 26 Blob loses its prototype across fake-indexeddb structuredClone.
    const { Blob: NodeBlob, File: NodeFile } = await import('node:buffer');
    const unsafeId = '../tts/openai/en-US/hello?world';
    await db.mediaAssets.add({
      id: unsafeId,
      kind: 'tts-cache',
      mimeType: 'audio/mpeg',
      blob: new NodeBlob(['mock-mp3-data'], { type: 'audio/mpeg' }) as unknown as Blob,
      byteSize: 13,
      createdAt: 12345
    });

    const zipBlob = await exportZipBackup(true);
    const zipBytes = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(zipBlob);
    });
    const JSZip = (await import('jszip')).default;
    const loadedZip = await JSZip.loadAsync(zipBytes);
    const mediaEntries = Object.keys(loadedZip.files).filter(
      (name) => name.startsWith('media/') && !loadedZip.files[name].dir
    );
    expect(mediaEntries).toHaveLength(1);
    expect(mediaEntries[0]).not.toContain('..');
    expect(mediaEntries[0]).not.toContain('?');
    expect(mediaEntries[0].split('/')).toHaveLength(2);

    await db.mediaAssets.clear();
    const zipFile = new NodeFile([new Uint8Array(zipBytes)], 'phonica-backup.zip', {
      type: 'application/zip'
    }) as unknown as File;
    await importBackupPayload(zipFile);

    const restored = await db.mediaAssets.get(unsafeId);
    expect(restored).toBeDefined();
    expect(restored?.id).toBe(unsafeId);
    expect(restored?.byteSize).toBe(13);
  });
});
