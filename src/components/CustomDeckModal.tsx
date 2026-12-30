import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles, X } from 'lucide-react';
import { db } from '../db/database';
import { splitSentences } from '../engine/normalize';
import { parseSrt } from '../engine/srtParser';
import { enrichTextWithBYOK } from '../providers/byokStt';
import { ALL_LEVELS } from '../content/levels';
import { useApp } from '../context/AppContext';
import type { CEFRLevel, LessonItem, MediaAsset } from '../types/domain';

export function CustomDeckModal({
  onClose,
  onSaved
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const { keys, settings } = useApp();
  const [sourceType, setSourceType] = useState<'text' | 'audio'>('text');
  const [title, setTitle] = useState('');
  const [level, setLevel] = useState<CEFRLevel>(settings.activeLevel);
  const [rawText, setRawText] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [srtText, setSrtText] = useState('');
  const [enrich, setEnrich] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasEnrichKey = Boolean(keys.geminiApiKey.trim() || keys.openaiApiKey.trim());

  const handleSave = async () => {
    setError(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a deck title.');
      return;
    }

    setSaving(true);
    try {
      const deckId = `deck-${Date.now()}`;
      let mediaAssetId: string | undefined;
      let pendingMediaAsset: MediaAsset | undefined;

      if (sourceType === 'audio' && audioFile) {
        mediaAssetId = `audio-${Date.now()}`;
        pendingMediaAsset = {
          id: mediaAssetId,
          kind: 'uploaded-audio',
          mimeType: audioFile.type || 'audio/mpeg',
          blob: audioFile,
          byteSize: audioFile.size,
          createdAt: Date.now()
        };
      }

      const lessons: LessonItem[] = [];
      if (sourceType === 'audio' && srtText.trim()) {
        const segments = parseSrt(srtText);
        for (const seg of segments) {
          lessons.push({
            id: `${deckId}-${lessons.length + 1}`,
            deckId,
            mediaAssetId,
            startTimeSec: seg.startTimeSec,
            endTimeSec: seg.endTimeSec,
            level,
            category: trimmedTitle,
            text: seg.text,
            ipa: '',
            linkedText: '',
            focusTags: ['linking-sounds'],
            translations: { en: seg.text },
            tips: { en: '' }
          });
        }
      }

      if (lessons.length === 0) {
        const sentences = splitSentences(sourceType === 'audio' ? srtText : rawText);
        if (sentences.length === 0) {
          setError('Please provide at least one sentence or valid SRT block.');
          setSaving(false);
          return;
        }
        for (const sentence of sentences) {
          let ipa = '';
          let linkedText = '';
          let translationEn = sentence;
          let translationTh = '';
          let tipEn = '';
          let tipTh = '';

          if (enrich && hasEnrichKey) {
            const meta = await enrichTextWithBYOK(sentence, keys, settings.uiLocale);
            ipa = meta.ipa ?? '';
            linkedText = meta.linkedText ?? '';
            translationEn = meta.translationEn ?? sentence;
            translationTh = meta.translationTh ?? '';
            tipEn = meta.tipEn ?? '';
            tipTh = meta.tipTh ?? '';
          }

          lessons.push({
            id: `${deckId}-${lessons.length + 1}`,
            deckId,
            mediaAssetId,
            level,
            category: trimmedTitle,
            text: sentence,
            ipa,
            linkedText,
            focusTags: ['linking-sounds'],
            translations: translationTh ? { en: translationEn, th: translationTh } : { en: translationEn },
            tips: tipTh ? { en: tipEn, th: tipTh } : { en: tipEn }
          });
        }
      }

      await db.transaction('rw', db.decks, db.lessons, db.mediaAssets, async () => {
        if (pendingMediaAsset) {
          await db.mediaAssets.add(pendingMediaAsset);
        }
        await db.decks.add({
          id: deckId,
          title: trimmedTitle,
          level,
          sourceType,
          itemCount: lessons.length,
          createdAt: Date.now()
        });
        await db.lessons.bulkAdd(lessons);
      });

      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save custom deck.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t('createDeck')}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSourceType('text')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              sourceType === 'text' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {t('deckSourceText')}
          </button>
          <button
            type="button"
            onClick={() => setSourceType('audio')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              sourceType === 'audio' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {t('deckSourceAudio')}
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <label className="sm:col-span-2 block space-y-1 text-sm">
            <span className="font-medium text-slate-700">{t('deckTitle')}</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">{t('levelLabel')}</span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as CEFRLevel)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
            >
              {ALL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </label>
        </div>

        {sourceType === 'audio' && (
          <div className="space-y-3">
            <input
              type="file"
              accept="audio/mpeg,audio/wav,audio/mp3,audio/*"
              onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-600"
            />
            <textarea
              value={srtText}
              onChange={(e) => setSrtText(e.target.value)}
              rows={5}
              placeholder="Paste .srt subtitles or plain transcript lines..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm font-mono"
            />
          </div>
        )}

        {sourceType === 'text' && (
          <>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={5}
              placeholder={t('deckTextPlaceholder')}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
            {hasEnrichKey && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={enrich}
                  onChange={(e) => setEnrich(e.target.checked)}
                />
                <Sparkles className="w-4 h-4 text-sky-600" />
                <span>{t('deckAutoEnrich')}</span>
              </label>
            )}
          </>
        )}

        {error && <p className="text-sm text-rose-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-700"
          >
            {t('deckCancel')}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
          >
            {t('deckSave')}
          </button>
        </div>
      </div>
    </div>
  );
}
