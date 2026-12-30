import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import type { CEFRLevel } from '../types/domain';

const QUESTIONS: Array<{ prompt: string; options: Array<{ label: string; score: number }> }> = [
  {
    prompt: 'When listening to natural English speech, how comfortable are you without subtitles?',
    options: [
      { label: 'I need single words and slow speech', score: 0 },
      { label: 'I catch simple daily phrases', score: 1 },
      { label: 'I follow everyday work/travel dialogs', score: 2 },
      { label: 'I understand fast connected speech & idioms', score: 3 }
    ]
  },
  {
    prompt: 'How familiar are you with linking sounds and reductions (e.g., "gonna", "Could you")?',
    options: [
      { label: 'New to these patterns', score: 0 },
      { label: 'I recognize a few common ones', score: 1 },
      { label: 'I hear them and can imitate most of them', score: 2 },
      { label: 'I use natural stress and intonation easily', score: 3 }
    ]
  }
];

function scoreToLevel(total: number): CEFRLevel {
  if (total <= 1) return 'A1';
  if (total === 2) return 'A2';
  if (total <= 4) return 'B1';
  if (total === 5) return 'B2';
  return 'C1';
}

export function PlacementModal({
  onClose,
  onSelectLevel
}: {
  onClose: () => void;
  onSelectLevel: (level: CEFRLevel) => void;
}) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<number[]>([0, 0]);
  const recommended = scoreToLevel(answers.reduce((acc, n) => acc + n, 0));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">{t('placementTitle')}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {QUESTIONS.map((q, qi) => (
            <div key={qi} className="space-y-2">
              <p className="text-sm font-medium text-slate-700">{q.prompt}</p>
              <div className="grid gap-2">
                {q.options.map((opt, oi) => (
                  <button
                    key={oi}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => prev.map((v, i) => (i === qi ? opt.score : v)))
                    }
                    className={`text-left text-sm px-3 py-2 rounded-xl border transition ${
                      answers[qi] === opt.score
                        ? 'border-sky-500 bg-sky-50 text-sky-900 font-medium'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div className="text-sm text-slate-600">
            Recommended: <span className="font-bold text-sky-700">{recommended}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectLevel(recommended);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
          >
            {t('placementApply')}
          </button>
        </div>
      </div>
    </div>
  );
}
