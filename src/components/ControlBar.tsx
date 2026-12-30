import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';
import type { Accent, PlaybackSpeed, PracticeMode, TranslationMode } from '../types/domain';

const SPEEDS: PlaybackSpeed[] = [0.7, 0.85, 0.95, 1, 1.05, 1.15];
const ACCENTS: Accent[] = ['en-US', 'en-GB', 'en-AU'];

export function ControlBar({
  mode,
  onModeChange
}: {
  mode: PracticeMode;
  onModeChange: (mode: PracticeMode) => void;
}) {
  const { t } = useTranslation();
  const { settings, updateScaffolds } = useApp();
  const { scaffolds } = settings;
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 px-2.5 py-2 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(['combined', 'listening', 'pronunciation'] as PracticeMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onModeChange(m)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                mode === m ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {m === 'combined'
                ? t('modeCombined')
                : m === 'listening'
                  ? t('modeListening')
                  : t('modePronunciation')}
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-label={t('customizeControls')}
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border shrink-0 transition ${
            isOpen
              ? 'bg-sky-50 border-sky-200 text-sky-800'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{scaffolds.speed}x</span>
        </button>
      </div>

      {isOpen && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateScaffolds({ showText: !scaffolds.showText })}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                scaffolds.showText ? 'bg-sky-50 border-sky-200 text-sky-800' : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              {t('controlText')}: {scaffolds.showText ? t('show') : t('hide')}
            </button>

            <button
              type="button"
              onClick={() => updateScaffolds({ showIpa: !scaffolds.showIpa })}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                scaffolds.showIpa ? 'bg-sky-50 border-sky-200 text-sky-800' : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              {t('controlIpa')}: {scaffolds.showIpa ? t('show') : t('hide')}
            </button>

            <button
              type="button"
              onClick={() => updateScaffolds({ showTips: !scaffolds.showTips })}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                scaffolds.showTips ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              {t('controlTips')}: {scaffolds.showTips ? t('show') : t('hide')}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center rounded-lg border border-slate-200 overflow-hidden text-xs">
              {(['th', 'en', 'off'] as TranslationMode[]).map((tm) => (
                <button
                  key={tm}
                  type="button"
                  onClick={() => updateScaffolds({ translationMode: tm })}
                  className={`px-2.5 py-1.5 font-medium uppercase ${
                    scaffolds.translationMode === tm
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tm === 'off' ? t('off') : tm.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label={t('controlSpeed')}
                value={scaffolds.speed}
                onChange={(e) => updateScaffolds({ speed: Number(e.target.value) as PlaybackSpeed })}
                className="text-xs rounded-lg border border-slate-200 px-2 py-1.5 bg-white"
              >
                {SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>

              <select
                aria-label={t('controlAccent')}
                value={scaffolds.accent}
                onChange={(e) => updateScaffolds({ accent: e.target.value as Accent })}
                className="text-xs rounded-lg border border-slate-200 px-2 py-1.5 bg-white"
              >
                {ACCENTS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
