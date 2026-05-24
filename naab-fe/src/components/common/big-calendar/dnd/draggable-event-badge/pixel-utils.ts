import type { CSSProperties } from 'react';

type CssLength = CSSProperties['height'];

export function parsePixelLength(
  value: string | number | undefined
): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;

  const normalized = value.trim();
  if (!normalized.endsWith('px')) return null;

  const parsed = Number.parseFloat(normalized);

  return Number.isFinite(parsed) ? parsed : null;
}

export function addPixelDeltaToLength(
  baseValue: CssLength | undefined,
  deltaPx: number,
  fallbackValue: string
): CssLength {
  if (typeof baseValue === 'number' && Number.isFinite(baseValue)) {
    return baseValue + deltaPx;
  }
  if (typeof baseValue !== 'string') return fallbackValue;

  const trimmed = baseValue.trim();
  if (!trimmed) return fallbackValue;

  const parsedPx = parsePixelLength(trimmed);
  if (parsedPx !== null) return `${parsedPx + deltaPx}px`;
  if (deltaPx === 0) return baseValue;

  return `calc(${trimmed} + ${deltaPx}px)`;
}
