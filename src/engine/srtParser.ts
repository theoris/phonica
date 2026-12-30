export interface SrtSegment {
  index: number;
  startTimeSec: number;
  endTimeSec: number;
  text: string;
}

const TIMESTAMP_RE =
  /(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/;

function toSeconds(h: string, m: string, s: string, ms: string): number {
  return Number(h) * 3600 + Number(m) * 60 + Number(s) + Number(ms) / 1000;
}

export function parseSrt(rawSrt: string): SrtSegment[] {
  const normalized = rawSrt.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const blocks = normalized.split(/\n[ \t]*\n+/);
  const segments: SrtSegment[] = [];

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) continue;

    const timeLineIdx = lines.findIndex((line) => TIMESTAMP_RE.test(line));
    if (timeLineIdx === -1) continue;

    const match = lines[timeLineIdx].match(TIMESTAMP_RE);
    if (!match) continue;

    const text = lines
      .slice(timeLineIdx + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (!text) continue;

    const parsedIndex = timeLineIdx > 0 ? Number(lines[timeLineIdx - 1]) : NaN;
    segments.push({
      index: Number.isFinite(parsedIndex) ? parsedIndex : segments.length + 1,
      startTimeSec: toSeconds(match[1], match[2], match[3], match[4]),
      endTimeSec: toSeconds(match[5], match[6], match[7], match[8]),
      text
    });
  }

  return segments;
}
