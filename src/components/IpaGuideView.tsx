import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Mic,
  Play,
  Square,
  Volume2
} from 'lucide-react';
import { PHONEMES } from '../content/phonemes';
import { resolveLocalizedText } from '../content';
import { useApp } from '../context/AppContext';
import { createTTSProvider } from '../providers/registry';
import { AudioRecorderService } from '../providers/audioRecorder';
import type { PhonemeCategory, PhonemeEntry } from '../types/domain';
import { VocalTractDiagram } from './VocalTractDiagram';

type CategoryFilter = 'all' | PhonemeCategory;

const CATEGORY_TABS: Array<{ id: CategoryFilter; labelKey: string; color: string }> = [
  { id: 'all', labelKey: 'ipaCatAll', color: 'bg-slate-900 text-white' },
  { id: 'short-vowel', labelKey: 'ipaCatShortVowel', color: 'bg-emerald-300 text-slate-950' },
  { id: 'long-vowel', labelKey: 'ipaCatLongVowel', color: 'bg-sky-300 text-slate-950' },
  { id: 'diphthong', labelKey: 'ipaCatDiphthong', color: 'bg-violet-300 text-slate-950' },
  { id: 'consonant', labelKey: 'ipaCatConsonant', color: 'bg-pink-300 text-slate-950' }
];

function renderHighlightedWord(word: string, highlight: string) {
  if (!highlight) return word;
  const idx = word.toLowerCase().indexOf(highlight.toLowerCase());
  if (idx === -1) return word;
  return (
    <>
      {word.slice(0, idx)}
      <span className="bg-amber-200 text-slate-950 px-0.5 rounded underline decoration-2 decoration-rose-500">
        {word.slice(idx, idx + highlight.length)}
      </span>
      {word.slice(idx + highlight.length)}
    </>
  );
}

export function IpaGuideView() {
  const { t } = useTranslation();
  const { settings, keys } = useApp();
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showChart, setShowChart] = useState(false);
  const [playingWord, setPlayingWord] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [userAudioUrl, setUserAudioUrl] = useState<string | null>(null);

  const recorderRef = useRef(new AudioRecorderService());
  const userAudioUrlRef = useRef<string | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const ttsProvider = useMemo(
    () => createTTSProvider(settings.ttsProvider, keys),
    [settings.ttsProvider, keys]
  );
  const ttsRef = useRef(ttsProvider);
  ttsRef.current = ttsProvider;

  const filtered = useMemo<PhonemeEntry[]>(
    () => (category === 'all' ? PHONEMES : PHONEMES.filter((p) => p.category === category)),
    [category]
  );
  const safeIndex = Math.min(selectedIndex, Math.max(0, filtered.length - 1));
  const current = filtered[safeIndex];

  useEffect(() => {
    setSelectedIndex(0);
  }, [category]);

  useEffect(() => {
    return () => {
      ttsRef.current.stop();
      recorderRef.current.cancel();
      if (userAudioUrlRef.current) {
        URL.revokeObjectURL(userAudioUrlRef.current);
        userAudioUrlRef.current = null;
      }
    };
  }, []);

  const handlePlayWord = async (word: string) => {
    ttsProvider.stop();
    setPlayingWord(word);
    try {
      await ttsProvider.speak({
        text: word,
        accent: settings.scaffolds.accent,
        speed: Math.min(settings.scaffolds.speed, 0.95)
      });
    } catch {
      // Non-fatal playback error
    } finally {
      setPlayingWord(null);
    }
  };

  const handleToggleRecord = async () => {
    if (isRecording) {
      setIsRecording(false);
      try {
        const rec = await recorderRef.current.stop();
        if (userAudioUrlRef.current) URL.revokeObjectURL(userAudioUrlRef.current);
        const url = URL.createObjectURL(rec.blob);
        userAudioUrlRef.current = url;
        setUserAudioUrl(url);
      } catch {
        // Ignore stop error
      }
      return;
    }
    try {
      await recorderRef.current.start();
      setIsRecording(true);
    } catch {
      // Mic denied or unsupported
    }
  };

  const handlePlayMyVoice = () => {
    if (!userAudioUrl) return;
    const audio = new Audio(userAudioUrl);
    void audio.play();
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = e.changedTouches[0];
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) setSelectedIndex((prev) => Math.min(filtered.length - 1, prev + 1));
      else setSelectedIndex((prev) => Math.max(0, prev - 1));
    }
  };

  if (!current) return null;

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="space-y-1">
        <h1 className="text-2xl font-black tracking-tight text-slate-900">{t('ipaTitle')}</h1>
        <p className="text-sm text-slate-600">{t('ipaSubtitle')}</p>
      </div>

      {/* Category filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 border-slate-900 transition ${
                active ? `${tab.color} shadow-[2px_2px_0_#0f172a]` : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>

      {/* Collapsible IPA Symbol Chart */}
      <div className="space-y-2">
        <button
          type="button"
          aria-expanded={showChart}
          onClick={() => setShowChart((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-2 rounded-xl bg-white anime-card-soft text-sm font-bold text-slate-800"
        >
          <span>{t('ipaChartToggle')} ({filtered.length})</span>
          {showChart ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showChart && (
          <div className="bg-white rounded-2xl anime-card-soft p-3 grid grid-cols-5 sm:grid-cols-8 gap-1.5">
            {filtered.map((item, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedIndex(idx);
                    setShowChart(false);
                  }}
                  className={`py-2 rounded-xl font-mono text-base font-black border-2 border-slate-900 transition ${
                    active ? 'bg-amber-300 text-slate-950 shadow-[2px_2px_0_#0f172a]' : 'bg-slate-50 text-slate-900 hover:bg-sky-100'
                  }`}
                >
                  {item.symbol}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Minimal Page-by-Page Phoneme Card */}
      <div
        key={current.id}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="bg-white rounded-3xl anime-card p-5 md:p-7 space-y-5 animate-anime-pop"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-20 h-20 rounded-2xl bg-amber-300 border-2 border-slate-900 shadow-[3px_3px_0_#0f172a] flex items-center justify-center font-mono text-3xl font-black text-slate-950 shrink-0">
              /{current.symbol}/
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-slate-900 leading-tight">
                {resolveLocalizedText(current.name, settings.uiLocale)}
              </h2>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                <span className={`px-2 py-0.5 rounded-full border-2 border-slate-900 ${
                  current.voiced ? 'bg-emerald-300 text-slate-950' : 'bg-slate-200 text-slate-800'
                }`}>
                  {current.voiced ? t('ipaVoiced') : t('ipaVoiceless')}
                </span>
                {current.nasal && (
                  <span className="px-2 py-0.5 rounded-full border-2 border-slate-900 bg-cyan-200 text-slate-950">
                    {t('ipaNasal')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <span className="text-xs font-black tabular-nums px-2.5 py-1 rounded-full bg-slate-100 border-2 border-slate-900 shrink-0">
            {safeIndex + 1} / {filtered.length}
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-4 items-start">
          <VocalTractDiagram entry={current} />

          <div className="space-y-3">
            <div className="rounded-2xl bg-indigo-50 border-2 border-slate-900 p-3.5 space-y-1">
              <div className="text-xs font-black uppercase tracking-wider text-indigo-800">
                {t('ipaHowTo')}
              </div>
              <p className="text-sm font-medium text-slate-800 leading-relaxed">
                {resolveLocalizedText(current.howTo, settings.uiLocale)}
              </p>
            </div>

            <div className="rounded-2xl bg-amber-50 border-2 border-slate-900 p-3.5 space-y-1">
              <div className="text-xs font-black uppercase tracking-wider text-amber-800">
                {t('ipaThaiTip')}
              </div>
              <p className="text-sm font-medium text-slate-800 leading-relaxed">
                {resolveLocalizedText(current.thaiMistake, settings.uiLocale)}
              </p>
            </div>
          </div>
        </div>

        {/* Dictionary Examples */}
        <div className="space-y-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600">
            {t('ipaExamples')}
          </h3>
          <div className="grid sm:grid-cols-3 gap-2.5">
            {current.examples.map((ex) => (
              <div
                key={ex.word}
                className="rounded-2xl bg-slate-50 border-2 border-slate-900 p-3 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-lg font-black text-slate-900 leading-tight">
                      {renderHighlightedWord(ex.word, ex.highlight)}
                    </div>
                    <div className="font-mono text-xs font-bold text-sky-700 mt-0.5">
                      {ex.ipa}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Play ${ex.word}`}
                    onClick={() => void handlePlayWord(ex.word)}
                    className={`p-2 rounded-xl border-2 border-slate-900 transition shrink-0 ${
                      playingWord === ex.word ? 'bg-sky-400 text-slate-950' : 'bg-sky-200 text-slate-950 hover:bg-sky-300'
                    }`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs font-medium text-slate-600">
                  {resolveLocalizedText(ex.meaning, settings.uiLocale)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Sticky Thumb Navigation + Record/Compare */}
      <div className="sticky bottom-16 md:bottom-4 z-10 bg-white/95 backdrop-blur rounded-2xl anime-card-soft p-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSelectedIndex((prev) => Math.max(0, prev - 1))}
          disabled={safeIndex === 0}
          aria-label={t('prevItem')}
          className="p-2.5 rounded-xl bg-slate-50 anime-btn text-slate-800 disabled:opacity-35"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleToggleRecord()}
            aria-label={isRecording ? t('stopRecord') : t('record')}
            className={`w-12 h-12 rounded-full flex items-center justify-center text-white anime-btn ${
              isRecording ? 'bg-rose-500 animate-pulse' : 'bg-indigo-600 hover:bg-indigo-500'
            }`}
          >
            {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={handlePlayMyVoice}
            disabled={!userAudioUrl}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-300 text-slate-950 text-xs font-black anime-btn disabled:opacity-35"
          >
            <Play className="w-4 h-4" />
            <span className="hidden sm:inline">{t('playMyVoice')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSelectedIndex((prev) => Math.min(filtered.length - 1, prev + 1))}
          disabled={safeIndex >= filtered.length - 1}
          aria-label={t('nextItem')}
          className="p-2.5 rounded-xl bg-slate-50 anime-btn text-slate-800 disabled:opacity-35"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
