import type { CSSProperties } from 'react';

export function parsePixelLength(
  value: string | number | undefined
): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;

  const normalized = value.trim();
  if (!normalized.endsWith('px')) return null;

  const parsed = Number.parseFloat(normalized);

  return Number.isFinite(parsed) ? parsed : null;
}

export function addPixelDeltaToLength(
  baseValue: CSSProperties['height'] | CSSProperties['marginTop'] | undefined,
  deltaPx: number,
  fallbackValue: string
): CSSProperties['height'] | CSSProperties['marginTop'] {
  if (typeof baseValue === 'number' && Number.isFinite(baseValue)) {
    return baseValue + deltaPx;
  }

  if (typeof baseValue === 'string' && baseValue.trim().length > 0) {
    const parsedPx = parsePixelLength(baseValue);
    if (parsedPx !== null) return `${parsedPx + deltaPx}px`;
    if (deltaPx === 0) return baseValue;

    return `calc(${baseValue} + ${deltaPx}px)`;
  }

  return fallbackValue;
}
