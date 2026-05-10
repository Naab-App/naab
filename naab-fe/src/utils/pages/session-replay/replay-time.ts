export function formatSessionReplayTime(
  ms: number,
  includeSubSeconds = true
): string {
  const pad2 = (value: number) => String(value).padStart(2, '0');
  const t = Math.max(0, Math.floor(ms));
  const msPart = t % 1000;
  const totalSec = Math.floor(t / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const base = h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`;

  return includeSubSeconds ? `${base}.${pad2(Math.floor(msPart / 10))}` : base;
}
