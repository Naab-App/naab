export function formatSessionReplayTime(
  ms: number,
  includeSubSeconds = true
): string {
  const t = Math.max(0, Math.floor(ms));
  const msPart = t % 1000;
  const totalSec = Math.floor(t / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  if (includeSubSeconds) {
    const centis = Math.floor(msPart / 10);
    const frac = `.${String(centis).padStart(2, '0')}`;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${frac}`;
    }

    return `${m}:${String(s).padStart(2, '0')}${frac}`;
  }

  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  return `${m}:${String(s).padStart(2, '0')}`;
}
