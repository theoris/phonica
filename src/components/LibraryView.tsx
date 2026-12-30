import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Play, Plus, Trash2, Upload } from 'lucide-react';
import {
  cleanupOldMedia,
  db,
  deleteDeckCascade,
  getStorageBreakdown,
  getWeakItems
} from '../db/database';
import { exportJsonBackup, exportZipBackup, importBackupPayload } from '../db/backup';
import { BUILTIN_LESSONS } from '../content';
import { useApp } from '../context/AppContext';
import type { CustomDeck, LessonItem, WeakItem } from '../types/domain';
import { CustomDeckModal } from './CustomDeckModal';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function LibraryView() {
  const { t } = useTranslation();
  const { startSession, dbRevision, bumpDbRevision, refreshSettings } = useApp();
  const [decks, setDecks] = useState<CustomDeck[]>([]);
  const [weakItems, setWeakItems] = useState<WeakItem[]>([]);
  const [storage, setStorage] = useState({
    recordingsBytes: 0,
    ttsCacheBytes: 0,
    uploadedBytes: 0,
    totalBytes: 0
  });
  const [showModal, setShowModal] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = async () => {
    const [d, w, s] = await Promise.all([
      db.decks.orderBy('createdAt').reverse().toArray(),
      getWeakItems(),
      getStorageBreakdown()
    ]);
    setDecks(d);
    setWeakItems(w);
    setStorage(s);
  };

  useEffect(() => {
    void reload();
  }, [dbRevision]);

  const handleOpenDeck = async (deck: CustomDeck) => {
    const items = await db.lessons.where('deckId').equals(deck.id).toArray();
    if (items.length > 0) startSession(items, 'combined', 0);
  };

  const handlePracticeWeak = async () => {
    const customLessons = await db.lessons.toArray();
    const map = new Map<string, LessonItem>();
    for (const l of [...BUILTIN_LESSONS, ...customLessons]) map.set(l.id, l);
    const items = weakItems
      .map((w) => map.get(w.itemId))
      .filter((x): x is LessonItem => Boolean(x));
    if (items.length > 0) startSession(items, 'combined', 0);
  };

  const handleExportJson = async () => {
    try {
      const json = await exportJsonBackup();
      downloadBlob(new Blob([json], { type: 'application/json' }), 'phonica-backup.json');
      setNotice('Exported JSON backup (API keys excluded).');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to export JSON backup.');
    }
  };

  const handleExportZip = async () => {
    try {
      const blob = await exportZipBackup(true);
      downloadBlob(blob, 'phonica-backup.zip');
      setNotice('Exported ZIP backup with local audio (API keys excluded).');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to export ZIP backup.');
    }
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const res = await importBackupPayload(file);
      refreshSettings();
      bumpDbRevision();
      await reload();
      setNotice(`Imported ${res.decks} decks, ${res.lessons} lessons, ${res.attempts} attempts.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Import failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">{t('libraryTitle')}</h1>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
        >
          <Plus className="w-4 h-4" />
          {t('createDeck')}
        </button>
      </div>

      {notice && (
        <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-2.5 text-sm text-sky-900">
          {notice}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t('customDecks')}</h2>
        {decks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            {t('createDeck')}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {decks.map((deck) => (
              <div
                key={deck.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-semibold text-slate-900">{deck.title}</h3>
                  <p className="text-xs text-slate-500">
                    {deck.level} · {deck.sourceType} · {deck.itemCount} items
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleOpenDeck(deck)}
                    className="p-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                    aria-label={t('startPractice')}
                  >
                    <Play className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteDeckCascade(deck.id);
                        bumpDbRevision();
                        await reload();
                      } catch (err) {
                        setNotice(err instanceof Error ? err.message : 'Failed to delete deck.');
                      }
                    }}
                    className="p-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50"
                    aria-label={t('deckDelete')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{t('weakItems')}</h2>
          {weakItems.length > 0 && (
            <button
              type="button"
              onClick={() => void handlePracticeWeak()}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600"
            >
              {t('practiceWeak')} ({weakItems.length})
            </button>
          )}
        </div>
        {weakItems.length === 0 ? (
          <p className="text-sm text-slate-500">{t('noWeakItems')}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {weakItems.slice(0, 6).map((item) => (
              <div key={item.itemId} className="py-2 flex items-center justify-between text-sm">
                <span className="font-mono text-xs text-slate-700">{item.itemId}</span>
                <span className="text-amber-700 font-medium">
                  {item.lastScore}% · {item.errorCount}x
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('storageTitle')}</h2>
          <span className="text-sm font-mono text-slate-600">{formatBytes(storage.totalBytes)}</span>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">Recordings</div>
            <div className="font-semibold text-sm">{formatBytes(storage.recordingsBytes)}</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">TTS Cache</div>
            <div className="font-semibold text-sm">{formatBytes(storage.ttsCacheBytes)}</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">Uploaded Audio</div>
            <div className="font-semibold text-sm">{formatBytes(storage.uploadedBytes)}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              try {
                const count = await cleanupOldMedia('user-recording', 30 * 24 * 60 * 60 * 1000);
                await reload();
                setNotice(`Deleted ${count} old recordings.`);
              } catch (err) {
                setNotice(err instanceof Error ? err.message : 'Failed to clean up recordings.');
              }
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium hover:bg-slate-50"
          >
            {t('cleanupRecordings')}
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                const count = await cleanupOldMedia('tts-cache', 0);
                await reload();
                setNotice(`Cleared ${count} cached TTS clips.`);
              } catch (err) {
                setNotice(err instanceof Error ? err.message : 'Failed to clear TTS cache.');
              }
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium hover:bg-slate-50"
          >
            {t('cleanupTtsCache')}
          </button>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleExportJson()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              {t('exportJson')}
            </button>
            <button
              type="button"
              onClick={() => void handleExportZip()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              {t('exportZip')}
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" />
              <span>{t('importBackup')}</span>
              <input
                type="file"
                accept=".json,.zip"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  void handleImport(file);
                }}
              />
            </label>
          </div>
          <p className="text-xs text-slate-500">{t('backupKeysNotice')}</p>
        </div>
      </section>

      {showModal && (
        <CustomDeckModal
          onClose={() => setShowModal(false)}
          onSaved={() => {
            bumpDbRevision();
          }}
        />
      )}
    </div>
  );
}
