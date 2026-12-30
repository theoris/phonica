export type MascotMood = 'idle' | 'playing' | 'recording' | 'happy' | 'retry';

export function AnimeMascot({
  mood = 'idle',
  size = 56,
  className = ''
}: {
  mood?: MascotMood;
  size?: number;
  className?: string;
}) {
  const accent =
    mood === 'recording'
      ? '#f43f5e'
      : mood === 'happy'
        ? '#10b981'
        : mood === 'playing'
          ? '#0ea5e9'
          : mood === 'retry'
            ? '#f59e0b'
            : '#6366f1';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${mood === 'idle' || mood === 'playing' ? 'animate-anime-float' : ''} ${className}`}
    >
      {/* Headphone arc */}
      <path d="M18 50C18 28 31 14 48 14C65 14 78 28 78 50" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
      <path d="M22 46C22 29 33 18 48 18C63 18 74 29 74 46" stroke={accent} strokeWidth="4" strokeLinecap="round" />

      {/* Sparkle badge */}
      {mood === 'happy' && (
        <path d="M77 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
      )}
      {mood === 'playing' && (
        <path d="M76 20v-8l8-2v8" stroke="#0ea5e9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      )}

      {/* Ear cups */}
      <rect x="8" y="42" width="14" height="24" rx="7" fill={accent} stroke="#0f172a" strokeWidth="3.5" />
      <rect x="74" y="42" width="14" height="24" rx="7" fill={accent} stroke="#0f172a" strokeWidth="3.5" />

      {/* Cute spirit face */}
      <rect x="20" y="26" width="56" height="54" rx="26" fill="#ffffff" stroke="#0f172a" strokeWidth="4" />
      {/* Top hair tuft */}
      <path d="M40 27c3-9 11-11 16-3-3 1-6 2-8 5-2-2-5-2-8-2z" fill="#38bdf8" stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />

      {/* Rosy anime cheeks */}
      <ellipse cx="32" cy="59" rx="6" ry="3.5" fill="#fda4af" opacity="0.85" />
      <ellipse cx="64" cy="59" rx="6" ry="3.5" fill="#fda4af" opacity="0.85" />

      {/* Eyes by mood */}
      {mood === 'happy' ? (
        <>
          <path d="M31 49c2-4 6-4 8 0" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M57 49c2-4 6-4 8 0" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
        </>
      ) : mood === 'retry' ? (
        <>
          <path d="M32 45l6 4-6 4" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M64 45l-6 4 6 4" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="35" cy="49" r="5" fill="#0f172a" />
          <circle cx="61" cy="49" r="5" fill="#0f172a" />
          <circle cx="33.5" cy="47.2" r="1.8" fill="#ffffff" />
          <circle cx="59.5" cy="47.2" r="1.8" fill="#ffffff" />
        </>
      )}

      {/* Mouth by mood */}
      {mood === 'recording' ? (
        <circle cx="48" cy="64" r="5" fill="#f43f5e" stroke="#0f172a" strokeWidth="2.5" />
      ) : mood === 'playing' ? (
        <ellipse cx="48" cy="64" rx="5.5" ry="4" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.5" />
      ) : mood === 'happy' ? (
        <path d="M40 61c2.5 6 13.5 6 16 0Z" fill="#fb7185" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />
      ) : mood === 'retry' ? (
        <path d="M42 66c3-3 9-3 12 0" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M42 62c2 4 10 4 12 0" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
      )}
    </svg>
  );
}
