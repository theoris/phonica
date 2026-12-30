import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HelpCircle, Repeat } from 'lucide-react';
import { buildFillBlankPrompt, checkDictation, getNextHintWord } from '../engine/dictation';
import { resolveLocalizedText } from '../content';
import type { LessonItem, ListeningSubMode, UILocale, WordDiffItem } from '../types/domain';

export function ListeningPanel({
  item,
  subMode,
  locale,
  onSubModeChange,
  onChecked,
  isLooping,
  onToggleLoop
}: {
  item: LessonItem;
  subMode: ListeningSubMode;
  locale: UILocale;
  onSubModeChange: (m: ListeningSubMode) => void;
  onChecked: (accuracy: number, wordStatuses?: WordDiffItem[]) => void;
  isLooping: boolean;
  onToggleLoop: () => void;
}) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState('');
  const [dictResult, setDictResult] = useState<{ wordStatuses: WordDiffItem[]; accuracy: number } | null>(null);
  const [blankInputs, setBlankInputs] = useState<Record<number, string>>({});
  const [blankChecked, setBlankChecked] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  useEffect(() => {
    setTyped('');
    setDictResult(null);
    setBlankInputs({});
    setBlankChecked(false);
    setSelectedOption(null);
  }, [item.id, subMode]);

  const fillBlank = useMemo(() => buildFillBlankPrompt(item.text, item.focusTags), [item.text, item.focusTags]);

  const handleCheckDictation = () => {
    const res = checkDictation(item.text, typed);
    setDictResult({ wordStatuses: res.wordStatuses, accuracy: res.accuracy });
    onChecked(res.accuracy, res.wordStatuses);
  };

  const handleCheckBlanks = () => {
    setBlankChecked(true);
    const blanks = fillBlank.displayParts.filter((p) => p.isBlank);
    const correct = blanks.filter(
      (b) => (blankInputs[b.index] ?? '').trim().toLowerCase() === (b.answer ?? '').toLowerCase()
    ).length;
    onChecked(blanks.length ? Math.round((correct / blanks.length) * 100) : 100);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['dictation', 'subDictation'],
            ['fill-blank', 'subFillBlank'],
            ['comprehension', 'subComprehension'],
            ['passive-loop', 'subPassiveLoop']
          ] as Array<[ListeningSubMode, string]>
        ).map(([id, key]) => (
          <button
            key={id}
            type="button"
            onClick={() => onSubModeChange(id)}
            className={`px-3 py-1 rounded-lg text-xs font-medium ${
              subMode === id ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t(key)}
          </button>
        ))}
      </div>

      {subMode === 'dictation' && (
        <div className="space-y-3">
          <textarea
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={t('dictationPlaceholder')}
            rows={2}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCheckDictation}
              className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700"
            >
              {t('checkAnswer')}
            </button>
            <button
              type="button"
              onClick={() => setTyped(getNextHintWord(item.text, typed))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm hover:bg-slate-200"
            >
              <HelpCircle className="w-4 h-4" />
              {t('revealHint')}
            </button>
          </div>
          {dictResult && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-sm font-semibold">
                {t('accuracy')}: {dictResult.accuracy}%
              </div>
              <div className="flex flex-wrap gap-1.5">
                {dictResult.wordStatuses.map((w, i) => (
                  <span
                    key={i}
                    className={`px-2 py-0.5 rounded text-sm ${
                      w.status === 'correct'
                        ? 'bg-emerald-100 text-emerald-800'
                        : w.status === 'omitted'
                          ? 'bg-rose-100 text-rose-800 line-through'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {w.word}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subMode === 'fill-blank' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-base leading-relaxed">
            {fillBlank.displayParts.map((part) => {
              if (!part.isBlank) return <span key={part.index}>{part.text}</span>;
              const val = blankInputs[part.index] ?? '';
              const ok = blankChecked && val.trim().toLowerCase() === (part.answer ?? '').toLowerCase();
              return (
                <input
                  key={part.index}
                  type="text"
                  value={val}
                  onChange={(e) => setBlankInputs((prev) => ({ ...prev, [part.index]: e.target.value }))}
                  placeholder="____"
                  className={`w-28 px-2 py-1 rounded-lg border text-sm text-center ${
                    !blankChecked
                      ? 'border-sky-300 bg-sky-50'
                      : ok
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                        : 'border-rose-400 bg-rose-50 text-rose-800'
                  }`}
                />
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleCheckBlanks}
            className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700"
          >
            {t('checkAnswer')}
          </button>
        </div>
      )}

      {subMode === 'comprehension' && (
        <div className="space-y-3">
          {item.listeningQuestion ? (
            <>
              <p className="font-medium text-slate-800">
                {resolveLocalizedText(item.listeningQuestion.prompt, locale)}
              </p>
              <div className="grid gap-2">
                {item.listeningQuestion.options.map((opt) => {
                  const chosen = selectedOption === opt.id;
                  const isCorrect = opt.id === item.listeningQuestion?.answerId;
                  const locked = selectedOption !== null;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        if (locked) return;
                        setSelectedOption(opt.id);
                        onChecked(isCorrect ? 100 : 0);
                      }}
                      className={`text-left px-3.5 py-2.5 rounded-xl border text-sm transition ${
                        !locked
                          ? 'border-slate-200 hover:bg-slate-50'
                          : isCorrect
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-medium'
                            : chosen
                              ? 'border-rose-400 bg-rose-50 text-rose-900'
                              : 'border-slate-200 opacity-60'
                      }`}
                    >
                      {resolveLocalizedText(opt.text, locale)}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">
              No comprehension question for this item — switch to Dictation or Fill in the Blank.
            </p>
          )}
        </div>
      )}

      {subMode === 'passive-loop' && (
        <div className="flex items-center justify-center py-4">
          <button
            type="button"
            onClick={onToggleLoop}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold transition ${
              isLooping ? 'bg-rose-600 text-white' : 'bg-sky-600 text-white hover:bg-sky-700'
            }`}
          >
            <Repeat className={`w-4 h-4 ${isLooping ? 'animate-spin' : ''}`} />
            {isLooping ? t('loopStop') : t('loopPlay')}
          </button>
        </div>
      )}
    </div>
  );
}
