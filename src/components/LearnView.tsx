import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, ListOrdered, Play, Search, Shuffle, Sparkles } from 'lucide-react';
import { ALL_FOCUS_TAGS, ALL_LEVELS, LEVEL_DEFAULTS } from '../content/levels';
import { BUILTIN_LESSONS, getBuiltInLessonsByLevel } from '../content';
import { orderLessons } from '../engine/lessonOrder';
import { db } from '../db/database';
import { useApp } from '../context/AppContext';
import type { CEFRLevel, FocusTag, PracticeMode, PracticeOrder } from '../types/domain';
import { PlacementModal } from './PlacementModal';
import { AnimeMascot } from './AnimeMascot';

const LEVEL_ACCENTS: Record<CEFRLevel, { badge: string; bar: string; active: string; rankKey: string }> = {
  A1: { badge: 'bg-emerald-300 text-slate-950', bar: 'bg-emerald-400', active: 'bg-emerald-400 text-slate-950', rankKey: 'rankA1' },
  A2: { badge: 'bg-sky-300 text-slate-950', bar: 'bg-sky-400', active: 'bg-sky-400 text-slate-950', rankKey: 'rankA2' },
  B1: { badge: 'bg-violet-300 text-slate-950', bar: 'bg-violet-400', active: 'bg-violet-400 text-slate-950', rankKey: 'rankB1' },
  B2: { badge: 'bg-fuchsia-300 text-slate-950', bar: 'bg-fuchsia-400', active: 'bg-fuchsia-400 text-slate-950', rankKey: 'rankB2' },
  C1: { badge: 'bg-amber-300 text-slate-950', bar: 'bg-amber-400', active: 'bg-amber-400 text-slate-950', rankKey: 'rankC1' }
};

export function LearnView() {
  const { t } = useTranslation();
  const { settings, updateSettings, applyLevelDefaults, startSession, dbRevision } = useApp();
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>(settings.activeLevel);
  const [selectedMode, setSelectedMode] = useState<PracticeMode>(settings.defaultMode);
  const [order, setOrder] = useState<PracticeOrder>(settings.practiceOrder);
  const [category, setCategory] = useState<string>('all');
  const [focusTag, setFocusTag] = useState<FocusTag | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [showPlacement, setShowPlacement] = useState(false);
  const [showLessonList, setShowLessonList] = useState(false);

  useEffect(() => {
    let active = true;
    void db.attempts.toArray().then((rows) => {
      if (active) setCompletedIds(new Set(rows.map((r) => r.itemId)));
    });
    return () => {
      active = false;
    };
  }, [dbRevision]);

  const levelLessons = useMemo(() => getBuiltInLessonsByLevel(selectedLevel), [selectedLevel]);
  const categories = useMemo(
    () => Array.from(new Set(levelLessons.map((item) => item.category))),
    [levelLessons]
  );
  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return levelLessons.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (focusTag !== 'all' && !item.focusTags.includes(focusTag)) return false;
      if (q && !item.id.toLowerCase().includes(q) && !item.text.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [levelLessons, category, focusTag, searchQuery]);

  const selectedDone = useMemo(
    () => levelLessons.filter((item) => completedIds.has(item.id)).length,
    [levelLessons, completedIds]
  );
  const selectedPct = levelLessons.length
    ? Math.round((selectedDone / levelLessons.length) * 100)
    : 0;

  const handleSelectLevel = (lvl: CEFRLevel) => {
    setSelectedLevel(lvl);
    setCategory('all');
    setSearchQuery('');
    applyLevelDefaults(lvl);
  };

  const handleSelectOrder = (nextOrder: PracticeOrder) => {
    setOrder(nextOrder);
    updateSettings({ practiceOrder: nextOrder });
  };

  const handleQuickStart = () => {
    const basePool = filteredLessons.length > 0 ? filteredLessons : levelLessons;
    const ordered = orderLessons(basePool, order);
    const startIdx = order === 'sequential'
      ? Math.max(0, ordered.findIndex((item) => !completedIds.has(item.id)))
      : 0;
    startSession(ordered, selectedMode, startIdx);
  };

  const accent = LEVEL_ACCENTS[selectedLevel];

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">{t('levelLabel')}</h1>
          <p className="text-sm text-slate-600">{t('appTagline')}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowPlacement(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold anime-btn shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          <span className="hidden sm:inline">{t('placementCheck')}</span>
        </button>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {ALL_LEVELS.map((lvl) => {
          const items = BUILTIN_LESSONS.filter((i) => i.level === lvl);
          const done = items.filter((i) => completedIds.has(i.id)).length;
          const pct = items.length ? Math.round((done / items.length) * 100) : 0;
          const active = selectedLevel === lvl;
          const style = LEVEL_ACCENTS[lvl];
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => handleSelectLevel(lvl)}
              className={`p-2.5 sm:p-3 rounded-2xl text-left transition anime-btn ${
                active ? `${style.active} -translate-y-0.5` : 'bg-white text-slate-900 hover:bg-slate-50'
              }`}
            >
              <div className="text-[10px] font-black tracking-wider opacity-75">
                {t(style.rankKey)}
              </div>
              <div className="text-base sm:text-lg font-black leading-tight">{lvl}</div>
              <div className="hidden sm:block text-[11px] font-semibold truncate opacity-80">
                {t(LEVEL_DEFAULTS[lvl].labelKey)}
              </div>
              <div className="mt-2 h-2 rounded-full overflow-hidden bg-white/70 border border-slate-900">
                <div className={`h-full ${active ? 'bg-slate-900' : style.bar}`} style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-3xl anime-card p-5 sm:p-6 space-y-5 animate-anime-pop">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AnimeMascot mood={selectedPct === 100 ? 'happy' : 'idle'} size={58} />
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-black px-2 py-0.5 rounded-full border-2 border-slate-900 ${accent.badge}`}>
                  {t(accent.rankKey)}
                </span>
                <span className="text-sm font-black text-slate-900">
                  {selectedLevel} · {t(LEVEL_DEFAULTS[selectedLevel].labelKey)}
                </span>
              </div>
              <div className="text-xs font-bold text-slate-600 mt-1 tabular-nums">
                {selectedDone} / {levelLessons.length} {t('lessonsCount')} ({selectedPct}%)
              </div>
            </div>
          </div>
          <span className="text-xs font-black px-2.5 py-1 rounded-full bg-slate-100 border-2 border-slate-900 text-slate-800">
            {LEVEL_DEFAULTS[selectedLevel].defaultSpeed}x
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['combined', 'listening', 'pronunciation'] as PracticeMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSelectedMode(mode)}
              className={`flex-1 min-w-[96px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition border-2 border-slate-900 ${
                selectedMode === mode
                  ? 'bg-indigo-600 text-white shadow-[2px_2px_0_#0f172a]'
                  : 'bg-slate-50 text-slate-800 hover:bg-slate-100'
              }`}
            >
              {mode === 'combined'
                ? t('modeCombined')
                : mode === 'listening'
                  ? t('modeListening')
                  : t('modePronunciation')}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleSelectOrder('sequential')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border-2 border-slate-900 transition ${
              order === 'sequential'
                ? 'bg-sky-300 text-slate-950 shadow-[2px_2px_0_#0f172a]'
                : 'bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ListOrdered className="w-4 h-4" />
            <span>{t('orderSequential')}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectOrder('random')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border-2 border-slate-900 transition ${
              order === 'random'
                ? 'bg-pink-300 text-slate-950 shadow-[2px_2px_0_#0f172a]'
                : 'bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Shuffle className="w-4 h-4" />
            <span>{t('orderRandom')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleQuickStart}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-amber-300 text-slate-950 text-base font-black anime-btn"
        >
          <Play className="w-5 h-5 fill-current" />
          {t('startPractice')}
        </button>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          aria-expanded={showLessonList}
          onClick={() => setShowLessonList((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-white anime-card-soft text-sm font-bold text-slate-800 hover:bg-slate-50"
        >
          <span>
            {showLessonList ? t('hideLessons') : t('browseLessons')} ({filteredLessons.length})
          </span>
          {showLessonList ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showLessonList && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('searchLessonPlaceholder')}
                  className="w-full pl-9 pr-3 py-2 text-sm font-medium rounded-xl border-2 border-slate-900 bg-white"
                />
              </div>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="text-sm font-bold rounded-xl border-2 border-slate-900 px-3 py-2 bg-white"
                aria-label="Category filter"
              >
                <option value="all">{t('categoryAll')}</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={focusTag}
                onChange={(e) => setFocusTag(e.target.value as FocusTag | 'all')}
                className="text-sm font-bold rounded-xl border-2 border-slate-900 px-3 py-2 bg-white"
                aria-label="Focus tag filter"
              >
                <option value="all">{t('focusAll')}</option>
                {ALL_FOCUS_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>

            {filteredLessons.length === 0 ? (
              <div className="bg-white rounded-2xl border-2 border-dashed border-slate-400 p-6 text-center text-sm font-medium text-slate-500">
                {t('noLessonsMatch')}
              </div>
            ) : (
              <div className="grid gap-2 max-h-96 overflow-y-auto pr-1">
                {filteredLessons.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => startSession(filteredLessons, selectedMode, idx)}
                    className="w-full text-left bg-white rounded-2xl border-2 border-slate-900 p-3.5 flex items-center justify-between gap-3 hover:bg-sky-50 transition"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                          {item.id}
                        </span>
                        <span className="font-bold text-slate-600">{item.category}</span>
                        {completedIds.has(item.id) && (
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-300 text-slate-950 font-black">
                            ✓
                          </span>
                        )}
                      </div>
                      <p className="font-bold text-sm text-slate-900 truncate">{item.text}</p>
                    </div>
                    <Play className="w-4 h-4 text-slate-700 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showPlacement && (
        <PlacementModal
          onClose={() => setShowPlacement(false)}
          onSelectLevel={handleSelectLevel}
        />
      )}
    </div>
  );
}
