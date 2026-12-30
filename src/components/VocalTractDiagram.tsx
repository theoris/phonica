import { useTranslation } from 'react-i18next';
import type { ArticulationPlace, LipShape, PhonemeEntry } from '../types/domain';

function buildTonguePath(place: ArticulationPlace, tongueX: number, tongueY: number): string {
  switch (place) {
    case 'dental':
      // Tip gently between/touching upper & lower teeth
      return 'M158 158 C156 122 140 100 108 100 C92 100 76 102 68 97 C76 112 96 118 118 122 C136 126 142 142 144 158 Z';
    case 'alveolar':
      // Tip lifted firmly toward alveolar ridge behind upper teeth
      return 'M158 158 C156 120 138 96 112 90 C100 88 92 78 88 73 C84 86 90 102 108 112 C128 122 140 140 144 158 Z';
    case 'postalveolar':
      // Blade curved just behind alveolar ridge
      return 'M158 158 C156 118 136 90 112 80 C104 76 98 73 94 74 C96 86 100 98 114 110 C130 124 140 142 144 158 Z';
    case 'palatal':
      // Middle/front tongue arched high toward hard palate
      return 'M158 158 C156 114 144 82 122 70 C112 65 102 72 96 88 C100 104 114 116 128 128 C138 136 142 148 144 158 Z';
    case 'velar':
      // Back of tongue raised up to soft palate (velum)
      return 'M158 158 C160 116 156 80 144 68 C136 62 124 72 114 90 C104 108 92 116 86 116 C98 124 122 126 134 136 C140 144 142 152 144 158 Z';
    case 'bilabial':
    case 'labiodental':
    case 'glottal':
      // Relaxed tongue low in mouth so lips/teeth/throat focus stands out
      return 'M158 158 C156 126 140 110 112 110 C96 110 86 112 80 114 C90 124 108 126 126 130 C138 134 142 146 144 158 Z';
    case 'vowel':
    default: {
      // Dynamic vowel tongue height/backness inside oral cavity
      const peakX = 96 + Math.max(0, Math.min(1, tongueX)) * 46;
      const peakY = 74 + Math.max(0, Math.min(1, tongueY)) * 40;
      const frontX = Math.max(76, peakX - 24);
      const backX = Math.min(156, peakX + 24);
      return `M158 158 C158 124 ${backX} ${peakY + 8} ${peakX} ${peakY} C${frontX} ${peakY + 8} 84 112 78 116 C90 128 112 128 128 134 C138 138 142 148 144 158 Z`;
    }
  }
}

function getLipPaths(lipShape: LipShape): { upper: string; lower: string; highlight: boolean } {
  switch (lipShape) {
    case 'pressed':
      return {
        upper: 'M62 84 C54 84 48 92 50 96 C54 98 62 96 66 94 Z',
        lower: 'M66 95 C58 95 50 96 50 100 C50 106 58 112 66 110 Z',
        highlight: true
      };
    case 'teeth-on-lip':
      return {
        upper: 'M64 82 C54 82 48 88 52 92 C58 94 64 92 68 90 Z',
        lower: 'M68 96 C62 96 54 96 54 100 C54 106 62 112 70 110 Z',
        highlight: true
      };
    case 'rounded':
      return {
        upper: 'M64 80 C48 80 42 86 44 92 C48 96 58 92 66 90 Z',
        lower: 'M66 102 C56 100 46 100 44 105 C42 112 52 118 68 114 Z',
        highlight: true
      };
    case 'spread':
      return {
        upper: 'M66 84 C56 83 50 86 52 90 C56 92 64 91 68 90 Z',
        lower: 'M68 102 C60 102 52 103 52 107 C52 112 60 114 68 112 Z',
        highlight: true
      };
    case 'neutral':
    default:
      return {
        upper: 'M66 83 C56 82 50 86 52 91 C56 94 64 92 68 91 Z',
        lower: 'M68 101 C60 101 52 102 52 107 C52 112 60 114 68 112 Z',
        highlight: false
      };
  }
}

export function VocalTractDiagram({ entry }: { entry: PhonemeEntry }) {
  const { t } = useTranslation();
  const tonguePath = buildTonguePath(entry.place, entry.tongueX, entry.tongueY);
  const lips = getLipPaths(entry.lipShape);
  const highlightTeeth = entry.place === 'dental' || entry.place === 'labiodental';
  const highlightPalate = entry.place === 'alveolar' || entry.place === 'postalveolar' || entry.place === 'palatal' || entry.place === 'velar';

  return (
    <div className="space-y-2">
      <div className="bg-sky-50/80 rounded-2xl border-2 border-slate-900 p-2.5 flex items-center justify-center">
        <svg
          viewBox="0 0 240 175"
          className="w-full max-w-[260px] h-auto"
          role="img"
          aria-label={`/${entry.symbol}/ ${t('ipaHowTo')}`}
        >
          {/* Head & profile silhouette */}
          <path
            d="M196 14 C132 10 82 14 68 42 C62 56 44 68 40 76 C37 81 48 84 62 84 L62 112 C56 122 58 136 74 142 C96 150 112 150 120 164 L196 164 Z"
            fill="#fff7ed"
            stroke="#0f172a"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {/* Nasal cavity */}
          <path
            d="M72 68 C88 46 130 40 158 56 C168 62 174 74 176 92 L166 92 C164 74 152 64 134 62 C110 60 88 64 72 68 Z"
            fill={entry.nasal ? '#cffafe' : '#fee2e2'}
            stroke="#0f172a"
            strokeWidth="2"
          />

          {/* Oral cavity backdrop */}
          <path
            d="M66 90 C84 74 128 66 158 76 C170 80 176 96 176 160 L142 160 L142 126 C118 122 86 116 66 106 Z"
            fill="#ffe4e6"
            stroke="#0f172a"
            strokeWidth="2"
          />

          {/* Hard & soft palate roof highlight */}
          <path
            d="M84 82 C102 68 134 66 154 76"
            fill="none"
            stroke={highlightPalate ? '#f59e0b' : '#fb7185'}
            strokeWidth={highlightPalate ? '7' : '4'}
            strokeLinecap="round"
          />

          {/* Upper & lower teeth */}
          <rect
            x="66"
            y="88"
            width="11"
            height="10"
            rx="2"
            fill={highlightTeeth ? '#fef08a' : '#ffffff'}
            stroke="#0f172a"
            strokeWidth="2"
          />
          <rect
            x="67"
            y="100"
            width="10"
            height="9"
            rx="2"
            fill={highlightTeeth ? '#fef08a' : '#ffffff'}
            stroke="#0f172a"
            strokeWidth="2"
          />

          {/* Dynamic Tongue */}
          <path
            d={tonguePath}
            fill="#fb7185"
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Lips */}
          <path
            d={lips.upper}
            fill={lips.highlight ? '#f472b6' : '#fda4af'}
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d={lips.lower}
            fill={lips.highlight ? '#f472b6' : '#fda4af'}
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Airflow arrows */}
          {entry.nasal ? (
            <path
              d="M168 148 L168 82 C164 56 116 48 64 68"
              fill="none"
              stroke="#06b6d4"
              strokeWidth="3"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M166 144 C164 114 148 92 108 92 L50 96"
              fill="none"
              stroke="#0ea5e9"
              strokeWidth="3"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
          )}

          {/* Vocal cords indicator at throat */}
          <circle
            cx="156"
            cy="152"
            r="9"
            fill={entry.voiced ? '#34d399' : '#cbd5e1'}
            stroke="#0f172a"
            strokeWidth="2.5"
          />
          {entry.voiced ? (
            <>
              <path d="M142 146c-3 4-3 8 0 12" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M170 146c3 4 3 8 0 12" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />
            </>
          ) : (
            <path d="M152 152h8" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          )}

          {/* Airflow exit dot/arrow tip */}
          {entry.nasal ? (
            <polygon points="56,71 67,62 69,72" fill="#06b6d4" stroke="#0f172a" strokeWidth="1" />
          ) : (
            <polygon points="36,96 49,90 49,102" fill="#0ea5e9" stroke="#0f172a" strokeWidth="1" />
          )}
        </svg>
      </div>

      {/* Compact color-coded organ legend */}
      <div className="flex flex-wrap justify-center gap-1.5 text-[11px] font-bold text-slate-700">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-slate-900">
          <span className="w-2.5 h-2.5 rounded-full bg-pink-400 border border-slate-900" />
          {t('ipaOrganLips')}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-slate-900">
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-200 border border-slate-900" />
          {t('ipaOrganTeeth')}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-slate-900">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400 border border-slate-900" />
          {t('ipaOrganTongue')}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-slate-900">
          <span className={`w-2.5 h-2.5 rounded-full border border-slate-900 ${entry.voiced ? 'bg-emerald-400' : 'bg-slate-300'}`} />
          {t('ipaOrganThroat')}
        </span>
        {entry.nasal && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-100 border border-slate-900 text-cyan-900">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 border border-slate-900" />
            {t('ipaOrganNose')}
          </span>
        )}
      </div>
    </div>
  );
}
