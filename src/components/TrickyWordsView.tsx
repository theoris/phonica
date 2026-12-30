import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ListOrdered,
  Mic,
  Play,
  Search,
  Shuffle,
  Square,
  Volume2,
  XCircle
} from 'lucide-react';
import { MISPRONOUNCED_WORDS, MISSPELLED_WORDS, orderByIdOrRandom } from '../content/trickyWords';
import { resolveLocalizedText } from '../content';
import { useApp } from '../context/AppContext';
import { createTTSProvider } from '../providers/registry';
import { AudioRecorderService } from '../providers/audioRecorder';
import type { MispronouncedWord, MisspelledWord, PracticeOrder } from '../types/domain';

type TrickyTab = 'pronounce' | 'spelling';
type SpellingMode = 'study' | 'quiz';

function maskWordInSentence(sentence: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return sentence.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '________');
}

export function TrickyWordsView() {
  const { t } = useTranslation();
  const { settings, keys } = useApp();
  const [tab, setTab] = useState<TrickyTab>('pronounce');
  const [spellingMode, setSpellingMode] = useState<SpellingMode>('study');
  const [order, setOrder] = useState<PracticeOrder>('sequential');
  const [category, setCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showList, setShowList] = useState(false);
  const [index, setIndex] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [typedSpelling, setTypedSpelling] = useState('');
  const [quizResult, setQuizResult] = useState<'correct' | 'wrong' | null>(null);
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

  const baseItems = tab === 'pronounce' ? MISPRONOUNCED_WORDS : MISSPELLED_WORDS;

  const categories = useMemo(
    () => Array.from(new Set(baseItems.map((item) => item.category))),
    [baseItems]
  );

  const orderedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = baseItems.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (q && !item.word.toLowerCase().includes(q) && !item.id.toLowerCase().includes(q)) return false;
      return true;
    });
    // shuffleSeed forces deterministic reshuffle when user clicks Random again
    void shuffleSeed;
    return orderByIdOrRandom(filtered, order);
  }, [baseItems, category, searchQuery, order, shuffleSeed]);

  const safeIndex = Math.min(index, Math.max(0, orderedItems.length - 1));
  const current = orderedItems[safeIndex];

  useEffect(() => {
    setIndex(0);
    setCategory('all');
    setSearchQuery('');
    setTypedSpelling('');
    setQuizResult(null);
  }, [tab]);

  useEffect(() => {
    setTypedSpelling('');
    setQuizResult(null);
  }, [current?.id, spellingMode]);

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

  const handleSpeak = async (text: string) => {
    ttsProvider.stop();
    try {
      await ttsProvider.speak({
        text,
        accent: settings.scaffolds.accent,
        speed: Math.min(settings.scaffolds.speed, 0.95)
      });
    } catch {
      // Non-fatal playback error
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
    void new Audio(userAudioUrl).play();
  };

  const handleCheckSpelling = () => {
    if (!current || tab !== 'spelling') return;
    const ok = typedSpelling.trim().toLowerCase() === current.word.toLowerCase();
    setQuizResult(ok ? 'correct' : 'wrong');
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
      if (dx < 0) setIndex((prev) => Math.min(orderedItems.length - 1, prev + 1));
      else setIndex((prev) => Math.max(0, prev - 1));
    }
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="space-y-1">
        <h1 className="text-2xl font-black tracking-tight text-slate-900">{t('trickyTitle')}</h1>
        <p className="text-sm text-slate-600">{t('trickySubtitle')}</p>
      </div>

      {/* Main Segmented Tabs */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTab('pronounce')}
          className={`px-3 py-2.5 rounded-2xl text-sm font-black border-2 border-slate-900 transition ${
            tab === 'pronounce'
              ? 'bg-rose-300 text-slate-950 shadow-[3px_3px_0_#0f172a]'
              : 'bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {t('trickyTabPronounce')} ({MISPRONOUNCED_WORDS.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('spelling')}
          className={`px-3 py-2.5 rounded-2xl text-sm font-black border-2 border-slate-900 transition ${
            tab === 'spelling'
              ? 'bg-violet-300 text-slate-950 shadow-[3px_3px_0_#0f172a]'
              : 'bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {t('trickyTabSpelling')} ({MISSPELLED_WORDS.length})
        </button>
      </div>

      {/* Toolbar: Order, Category & Browse Toggle */}
      <div className="bg-white rounded-2xl anime-card-soft p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setOrder('sequential');
              setIndex(0);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border-2 border-slate-900 ${
              order === 'sequential' ? 'bg-sky-300 text-slate-950' : 'bg-slate-50 text-slate-700'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>{t('orderSequential')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOrder('random');
              setShuffleSeed((s) => s + 1);
              setIndex(0);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border-2 border-slate-900 ${
              order === 'random' ? 'bg-pink-300 text-slate-950' : 'bg-slate-50 text-slate-700'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>{t('orderRandom')}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Category filter"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setIndex(0);
            }}
            className="text-xs font-bold rounded-xl border-2 border-slate-900 px-2.5 py-1.5 bg-white"
          >
            <option value="all">{t('categoryAll')}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-expanded={showList}
            onClick={() => setShowList((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border-2 border-slate-900 bg-amber-200 text-slate-950"
          >
            <span>{showList ? t('trickyHideWords') : t('trickyBrowseWords')}</span>
            {showList ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Browse + Search Drawer */}
      {showList && (
        <div className="bg-white rounded-2xl anime-card-soft p-3 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIndex(0);
              }}
              placeholder={t('trickySearchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 text-sm font-medium rounded-xl border-2 border-slate-900 bg-white"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-1">
            {orderedItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setIndex(idx);
                  setShowList(false);
                }}
                className={`text-left px-3 py-2 rounded-xl border-2 border-slate-900 flex items-center justify-between gap-2 text-xs transition ${
                  idx === safeIndex ? 'bg-amber-300 font-black' : 'bg-slate-50 hover:bg-sky-50 font-bold'
                }`}
              >
                <span className="truncate">{item.word}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-white shrink-0">
                  {item.id}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Minimal Page-by-Page Card */}
      {!current ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-slate-400 p-8 text-center text-sm font-medium text-slate-500">
          {t('noLessonsMatch')}
        </div>
      ) : tab === 'pronounce' ? (
        <MispronouncedCard
          item={current as MispronouncedWord}
          locale={settings.uiLocale}
          index={safeIndex}
          total={orderedItems.length}
          onSpeak={handleSpeak}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        />
      ) : (
        <MisspelledCard
          item={current as MisspelledWord}
          locale={settings.uiLocale}
          index={safeIndex}
          total={orderedItems.length}
          spellingMode={spellingMode}
          onSpellingModeChange={setSpellingMode}
          typedSpelling={typedSpelling}
          onTypedSpellingChange={setTypedSpelling}
          quizResult={quizResult}
          onCheckSpelling={handleCheckSpelling}
          onSpeak={handleSpeak}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        />
      )}

      {/* Sticky Bottom Thumb Nav */}
      <div className="sticky bottom-16 md:bottom-4 z-10 bg-white/95 backdrop-blur rounded-2xl anime-card-soft p-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
          disabled={safeIndex === 0}
          aria-label={t('prevItem')}
          className="p-2.5 rounded-xl bg-slate-50 anime-btn text-slate-800 disabled:opacity-35"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          {current && (
            <button
              type="button"
              onClick={() => void handleSpeak(current.word)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-300 text-slate-950 text-xs font-black anime-btn"
            >
              <Volume2 className="w-4 h-4" />
              <span className="hidden sm:inline">{t('trickyPlayWord')}</span>
            </button>
          )}
          {tab === 'pronounce' && (
            <>
              <button
                type="button"
                onClick={() => void handleToggleRecord()}
                aria-label={isRecording ? t('stopRecord') : t('record')}
                className={`w-11 h-11 rounded-full flex items-center justify-center text-white anime-btn ${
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
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIndex((prev) => Math.min(orderedItems.length - 1, prev + 1))}
          disabled={safeIndex >= orderedItems.length - 1}
          aria-label={t('nextItem')}
          className="p-2.5 rounded-xl bg-slate-50 anime-btn text-slate-800 disabled:opacity-35"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

function MispronouncedCard({
  item,
  locale,
  index,
  total,
  onSpeak,
  onTouchStart,
  onTouchEnd
}: {
  item: MispronouncedWord;
  locale: 'en' | 'th';
  index: number;
  total: number;
  onSpeak: (text: string) => Promise<void>;
  onTouchStart: (e: React.TouchEvent<HTMLDivElement>) => void;
  onTouchEnd: (e: React.TouchEvent<HTMLDivElement>) => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      key={item.id}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="bg-white rounded-3xl anime-card p-5 md:p-8 space-y-4 animate-anime-pop"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
            {item.id}
          </span>
          <span className="font-bold px-2 py-0.5 rounded-full bg-rose-100 border border-slate-900 text-slate-800">
            {item.category}
          </span>
        </div>
        <span className="font-black tabular-nums text-slate-700">
          {index + 1} / {total}
        </span>
      </div>

      <div className="text-center space-y-2 py-2">
        <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
          {item.word}
        </h2>
        <div className="inline-block font-mono text-base font-bold px-3 py-1 rounded-xl bg-sky-100 border-2 border-slate-900 text-sky-900">
          {item.ipa}
        </div>
        <p className="text-sm font-bold text-emerald-800">
          {resolveLocalizedText(item.meaning, locale)}
        </p>
      </div>

      <div className="rounded-2xl bg-rose-50 border-2 border-slate-900 p-3.5 flex items-start gap-2.5 text-sm">
        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-black text-rose-800">{t('trickyCommonWrong')}: </span>
          <span className="font-medium text-slate-800">
            {resolveLocalizedText(item.commonWrong, locale)}
          </span>
        </div>
      </div>

      <div className="rounded-2xl bg-amber-50 border-2 border-slate-900 p-3.5 text-sm font-medium text-amber-950">
        {resolveLocalizedText(item.tip, locale)}
      </div>

      <div className="rounded-2xl bg-slate-50 border-2 border-slate-900 p-3.5 flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-800 italic">“{item.example}”</p>
        <button
          type="button"
          onClick={() => void onSpeak(item.example)}
          aria-label={t('trickyPlayExample')}
          className="p-2 rounded-xl bg-sky-200 border-2 border-slate-900 hover:bg-sky-300 shrink-0"
        >
          <Volume2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function MisspelledCard({
  item,
  locale,
  index,
  total,
  spellingMode,
  onSpellingModeChange,
  typedSpelling,
  onTypedSpellingChange,
  quizResult,
  onCheckSpelling,
  onSpeak,
  onTouchStart,
  onTouchEnd
}: {
  item: MisspelledWord;
  locale: 'en' | 'th';
  index: number;
  total: number;
  spellingMode: SpellingMode;
  onSpellingModeChange: (m: SpellingMode) => void;
  typedSpelling: string;
  onTypedSpellingChange: (val: string) => void;
  quizResult: 'correct' | 'wrong' | null;
  onCheckSpelling: () => void;
  onSpeak: (text: string) => Promise<void>;
  onTouchStart: (e: React.TouchEvent<HTMLDivElement>) => void;
  onTouchEnd: (e: React.TouchEvent<HTMLDivElement>) => void;
}) {
  const { t } = useTranslation();
  const showAnswer = spellingMode === 'study' || quizResult !== null;

  return (
    <div
      key={`${item.id}-${spellingMode}`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="bg-white rounded-3xl anime-card p-5 md:p-8 space-y-4 animate-anime-pop"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
            {item.id}
          </span>
          <span className="font-bold px-2 py-0.5 rounded-full bg-violet-100 border border-slate-900 text-slate-800">
            {item.category}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border-2 border-slate-900 overflow-hidden">
            {(['study', 'quiz'] as SpellingMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onSpellingModeChange(m)}
                className={`px-2.5 py-1 text-[11px] font-bold ${
                  spellingMode === m ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700'
                }`}
              >
                {m === 'study' ? t('trickyStudyMode') : t('trickyQuizMode')}
              </button>
            ))}
          </div>
          <span className="font-black tabular-nums text-slate-700">
            {index + 1} / {total}
          </span>
        </div>
      </div>

      <div className="text-center space-y-2 py-2">
        {showAnswer ? (
          <>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
              {item.word}
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="font-mono text-sm font-bold px-2.5 py-1 rounded-xl bg-sky-100 border-2 border-slate-900 text-sky-900">
                {item.ipa}
              </span>
              <span className="text-xs font-black px-2.5 py-1 rounded-xl bg-amber-200 border-2 border-slate-900 text-slate-950">
                {t('trickyTrap')}: {item.trapHighlight}
              </span>
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <div className="text-2xl font-mono tracking-[0.25em] text-slate-400 py-1">
              • • • • •
            </div>
            <p className="text-xs font-mono text-slate-500">{item.ipa}</p>
          </div>
        )}
        <p className="text-sm font-bold text-emerald-800">
          {resolveLocalizedText(item.meaning, locale)}
        </p>
      </div>

      {spellingMode === 'quiz' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onCheckSpelling();
          }}
          className="space-y-2.5"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={typedSpelling}
              onChange={(e) => onTypedSpellingChange(e.target.value)}
              placeholder={t('trickyTypeSpelling')}
              className="flex-1 px-3.5 py-2.5 rounded-xl border-2 border-slate-900 text-sm font-bold"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-amber-300 text-slate-950 text-sm font-black anime-btn"
            >
              {t('checkAnswer')}
            </button>
          </div>
          {quizResult === 'correct' && (
            <div className="flex items-center gap-2 text-sm font-black text-emerald-700 bg-emerald-50 border-2 border-emerald-500 rounded-xl px-3 py-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('trickyCorrect')}</span>
            </div>
          )}
          {quizResult === 'wrong' && (
            <div className="flex items-center gap-2 text-sm font-bold text-rose-800 bg-rose-50 border-2 border-rose-500 rounded-xl px-3 py-2">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>{t('trickyTryAgain')}</span>
            </div>
          )}
        </form>
      )}

      {showAnswer && (
        <>
          <div className="rounded-2xl bg-rose-50 border-2 border-slate-900 p-3.5 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-black text-rose-800">{t('trickyCommonWrong')}:</span>
            {item.commonWrong.map((w) => (
              <span
                key={w}
                className="font-mono line-through px-2 py-0.5 rounded bg-white border border-rose-300 text-rose-700"
              >
                {w}
              </span>
            ))}
          </div>

          <div className="rounded-2xl bg-amber-50 border-2 border-slate-900 p-3.5 text-sm">
            <span className="font-black text-amber-900">{t('trickyMemoryTip')}: </span>
            <span className="font-medium text-amber-950">
              {resolveLocalizedText(item.memoryTip, locale)}
            </span>
          </div>
        </>
      )}

      <div className="rounded-2xl bg-slate-50 border-2 border-slate-900 p-3.5 flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-800 italic">
          “{showAnswer ? item.example : maskWordInSentence(item.example, item.word)}”
        </p>
        <button
          type="button"
          onClick={() => void onSpeak(item.example)}
          aria-label={t('trickyPlayExample')}
          className="p-2 rounded-xl bg-sky-200 border-2 border-slate-900 hover:bg-sky-300 shrink-0"
        >
          <Volume2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
