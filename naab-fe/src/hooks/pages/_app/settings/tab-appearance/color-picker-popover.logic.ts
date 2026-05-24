import type { CSSProperties } from 'react';
import type { ForegroundOverride } from '@/utils/common/apply-preferences';

function getOverrideColor(override: ForegroundOverride): string | null {
  if (override === 'dark') {
    return '#000000';
  }

  if (override === 'light') {
    return '#ffffff';
  }

  return null;
}

export function getColorPickerPreviewStyle(
  localColor: string,
  foregroundOverride: ForegroundOverride
): CSSProperties {
  const overrideColor = getOverrideColor(foregroundOverride);
  if (!overrideColor) {
    return { backgroundColor: localColor };
  }

  return {
    background: `linear-gradient(135deg, ${localColor} 50%, ${overrideColor} 50%)`
  };
}

export function getForegroundOverrideToggleSwatchStyle(
  foregroundOverride: ForegroundOverride
): CSSProperties {
  if (foregroundOverride === 'dark') {
    return { backgroundColor: '#000000' };
  }

  if (foregroundOverride === 'light') {
    return { backgroundColor: '#ffffff' };
  }

  return {
    background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.85) 50%, #ffffff 50%)'
  };
}
