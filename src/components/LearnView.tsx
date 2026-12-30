import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, Play, Sparkles } from 'lucide-react';
import { ALL_FOCUS_TAGS, ALL_LEVELS, LEVEL_DEFAULTS } from '../content/levels';
import { BUILTIN_LESSONS, getBuiltInLessonsByLevel } from '../content';
import { db } from '../db/database';
import { useApp } from '../context/AppContext';
import type { CEFRLevel, FocusTag, PracticeMode } from '../types/domain';
import { PlacementModal } from './PlacementModal';

export function LearnView() {
  const { t } = useTranslation();
  const { settings, applyLevelDefaults, startSession, dbRevision } = useApp();
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>(settings.activeLevel);
  const [selectedMode, setSelectedMode] = useState<PracticeMode>(settings.defaultMode);
  const [category, setCategory] = useState<string>('all');
  const [focusTag, setFocusTag] = useState<FocusTag | 'all'>('all');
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
  const filteredLessons = useMemo(
    () =>
      levelLessons.filter((item) => {
        if (category !== 'all' && item.category !== category) return false;
        if (focusTag !== 'all' && !item.focusTags.includes(focusTag)) return false;
        return true;
      }),
    [levelLessons, category, focusTag]
  );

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
    applyLevelDefaults(lvl);
  };

  const handleQuickStart = () => {
    const pool = filteredLessons.length > 0 ? filteredLessons : levelLessons;
    const firstUncompleted = pool.findIndex((item) => !completedIds.has(item.id));
    startSession(pool, selectedMode, firstUncompleted >= 0 ? firstUncompleted : 0);
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('levelLabel')}</h1>
          <p className="text-sm text-slate-500">{t('appTagline')}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowPlacement(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-xs sm:text-sm font-medium hover:bg-sky-100 shrink-0"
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
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => handleSelectLevel(lvl)}
              className={`p-2.5 sm:p-3.5 rounded-2xl border text-left transition ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-sky-300'
              }`}
            >
              <div className="text-base sm:text-lg font-bold">{lvl}</div>
              <div className={`hidden sm:block text-xs truncate ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {t(LEVEL_DEFAULTS[lvl].labelKey)}
              </div>
              <div className={`mt-2 h-1.5 rounded-full overflow-hidden ${active ? 'bg-slate-700' : 'bg-slate-100'}`}>
                <div className="h-full bg-sky-400" style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-700">
              {selectedLevel} · {t(LEVEL_DEFAULTS[selectedLevel].labelKey)}
            </div>
            <div className="text-sm text-slate-500 mt-1 tabular-nums">
              {selectedDone} / {levelLessons.length} {t('lessonsCount')} ({selectedPct}%)
            </div>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
            {LEVEL_DEFAULTS[selectedLevel].defaultSpeed}x
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['combined', 'listening', 'pronunciation'] as PracticeMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSelectedMode(mode)}
              className={`flex-1 min-w-[100px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                selectedMode === mode
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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

        <button
          type="button"
          onClick={handleQuickStart}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-slate-900 text-white text-base font-semibold hover:bg-slate-800 shadow-sm transition"
        >
          <Play className="w-5 h-5" />
          {t('startPractice')}
        </button>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          aria-expanded={showLessonList}
          onClick={() => setShowLessonList((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <span>
            {showLessonList ? t('hideLessons') : t('browseLessons')} ({filteredLessons.length})
          </span>
          {showLessonList ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showLessonList && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="text-sm rounded-xl border border-slate-200 px-3 py-2 bg-white"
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
                className="text-sm rounded-xl border border-slate-200 px-3 py-2 bg-white"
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
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                {t('noLessonsMatch')}
              </div>
            ) : (
              <div className="grid gap-2.5">
                {filteredLessons.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => startSession(filteredLessons, selectedMode, idx)}
                    className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3 hover:border-sky-300 transition"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">{item.category}</span>
                        {completedIds.has(item.id) && (
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                            ✓
                          </span>
                        )}
                      </div>
                      <p className="font-medium text-slate-900 truncate">{item.text}</p>
                    </div>
                    <Play className="w-4 h-4 text-slate-400 shrink-0" />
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
