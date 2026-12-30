import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, Sparkles } from 'lucide-react';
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

  useEffect(() => {
    void db.attempts.toArray().then((rows) => {
      setCompletedIds(new Set(rows.map((r) => r.itemId)));
    });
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

  const handleSelectLevel = (lvl: CEFRLevel) => {
    setSelectedLevel(lvl);
    setCategory('all');
    applyLevelDefaults(lvl);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('levelLabel')}</h1>
          <p className="text-sm text-slate-500">{t('appTagline')}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowPlacement(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-sm font-medium hover:bg-sky-100 self-start"
        >
          <Sparkles className="w-4 h-4" />
          {t('placementCheck')}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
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
              className={`p-3.5 rounded-2xl border text-left transition ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-sky-300'
              }`}
            >
              <div className="text-lg font-bold">{lvl}</div>
              <div className={`text-xs ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {t(LEVEL_DEFAULTS[lvl].labelKey)}
              </div>
              <div className={`mt-3 h-1.5 rounded-full overflow-hidden ${active ? 'bg-slate-700' : 'bg-slate-100'}`}>
                <div className="h-full bg-sky-400" style={{ width: `${pct}%` }} />
              </div>
              <div className={`mt-1 text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {done}/{items.length}
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div className="flex flex-wrap gap-2">
          {(['combined', 'listening', 'pronunciation'] as PracticeMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSelectedMode(mode)}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium transition ${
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
      </div>

      <div className="grid gap-3">
        {filteredLessons.map((item, idx) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {item.category}
                </span>
                {completedIds.has(item.id) && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    ✓
                  </span>
                )}
                {item.focusTags.map((tag) => (
                  <span key={tag} className="text-[11px] px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                    {tag}
                  </span>
                ))}
              </div>
              <p className="font-medium text-slate-900">{item.text}</p>
              <p className="text-xs text-slate-500 font-mono">{item.ipa}</p>
            </div>

            <button
              type="button"
              onClick={() => startSession(filteredLessons, selectedMode, idx)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 shrink-0"
            >
              <Play className="w-4 h-4" />
              {t('startPractice')}
            </button>
          </div>
        ))}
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
