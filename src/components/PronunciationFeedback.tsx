import { useTranslation } from 'react-i18next';
import { Check, RotateCcw } from 'lucide-react';
import type { AssessmentResult } from '../types/domain';

export function PronunciationFeedback({
  result,
  isSelfAssessment,
  onSelfAssess
}: {
  result: AssessmentResult | null;
  isSelfAssessment: boolean;
  onSelfAssess: (score: number) => void;
}) {
  const { t } = useTranslation();

  if (result) {
    return (
      <div className="bg-slate-50 rounded-xl p-4 space-y-3 border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-slate-700">
            {t('scoreLabel')}:{' '}
            <span className={result.overallScore >= 80 ? 'text-emerald-600' : 'text-amber-600'}>
              {result.overallScore}%
            </span>
          </div>
          <div className="flex gap-3 text-xs text-slate-500">
            {result.accuracyScore !== undefined && <span>{t('accuracy')}: {result.accuracyScore}%</span>}
            {result.fluencyScore !== undefined && <span>{t('fluency')}: {result.fluencyScore}%</span>}
            {result.completenessScore !== undefined && <span>{t('completeness')}: {result.completenessScore}%</span>}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {result.wordStatuses.map((w, i) => {
            const cls =
              w.status === 'correct'
                ? 'bg-emerald-100 text-emerald-800'
                : w.status === 'substituted'
                  ? 'bg-amber-100 text-amber-800'
                  : w.status === 'omitted'
                    ? 'bg-rose-100 text-rose-800 line-through'
                    : 'bg-slate-200 text-slate-600';
            return (
              <span key={i} className={`px-2 py-1 rounded-lg text-sm font-medium ${cls}`}>
                {w.status === 'substituted' && w.spoken ? `${w.word} (${w.spoken})` : w.word}
              </span>
            );
          })}
        </div>

        {result.phonemes && result.phonemes.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200">
            {result.phonemes.map((p, idx) => (
              <span key={idx} className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200">
                {p.phoneme} {p.accuracy}%
              </span>
            ))}
          </div>
        )}

        {result.feedbackText && (
          <p className="text-sm text-slate-700 bg-white rounded-lg p-3 border border-slate-200">
            {result.feedbackText}
          </p>
        )}
      </div>
    );
  }

  if (isSelfAssessment) {
    return (
      <div className="flex flex-wrap gap-2 justify-center pt-1">
        <button
          type="button"
          onClick={() => onSelfAssess(95)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
        >
          <Check className="w-4 h-4" />
          {t('gotIt')}
        </button>
        <button
          type="button"
          onClick={() => onSelfAssess(55)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-100 text-amber-900 text-sm font-medium hover:bg-amber-200"
        >
          <RotateCcw className="w-4 h-4" />
          {t('practiceAgain')}
        </button>
      </div>
    );
  }

  return null;
}
