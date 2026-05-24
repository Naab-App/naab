function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatSessionReplaySpeedOptionValue(value: number): string {
  if (!Number.isFinite(value)) {
    return String(value);
  }
  if (Number.isInteger(value)) {
    return String(value);
  }

  return value.toFixed(1);
}

export function formatSessionReplayTime(ms: number, includeSubSeconds = true): string {
  const t = Math.max(0, Math.floor(ms));
  const sec = Math.floor(t / 1000);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const base = h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`;
  return includeSubSeconds
    ? `${base}.${pad2(Math.floor((t % 1000) / 10))}`
    : base;
}
