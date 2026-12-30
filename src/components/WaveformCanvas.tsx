interface WaveformCanvasProps {
  peaks: number[];
  label: string;
  tone?: 'sky' | 'emerald';
}

export function WaveformCanvas({ peaks, label, tone = 'sky' }: WaveformCanvasProps) {
  const barClass = tone === 'emerald' ? 'bg-emerald-500' : 'bg-sky-500';
  const normalized = peaks.length > 0 ? peaks : Array.from({ length: 32 }, (_, i) => 0.2 + Math.abs(Math.sin(i * 0.4)) * 0.5);

  return (
    <div className="bg-slate-100 rounded-xl p-3">
      <div className="text-[11px] font-medium text-slate-500 mb-2">{label}</div>
      <div
        role="img"
        aria-label={label}
        className="h-12 flex items-center gap-[3px]"
      >
        {normalized.map((peak, idx) => (
          <div
            key={idx}
            className={`flex-1 rounded-full ${barClass}`}
            style={{ height: `${Math.max(12, Math.round(peak * 100))}%` }}
          />
        ))}
      </div>
    </div>
  );
}
