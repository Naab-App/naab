import type { ToothColorPalette } from '@/components/common/teeth-schema/treatment-colors';
import type { ToothStatus } from '@/components/common/teeth-schema/types';
import type { ToothSvgStyle } from '@/utils/common/tooth-schema/types';

export const DEFAULT_TOOTH_SVG_STYLE: ToothSvgStyle = {
  fillRule: 'evenodd',
  clipRule: 'evenodd',
  strokeLinejoin: 'round',
  strokeMiterlimit: 2
};

const DEFAULT_TOOTH_COLORS: Record<ToothStatus, ToothColorPalette> = {
  healthy: {
    fill: 'white',
    accent: '#a5b1c0'
  },
  warning: {
    fill: '#fef3c7',
    accent: '#f59e0b'
  },
  danger: {
    fill: '#fee2e2',
    accent: '#ef4444'
  }
};

export function getToothColors(
  status: ToothStatus = 'healthy',
  isSelected = false,
  customColors?: ToothColorPalette
): ToothColorPalette {
  if (customColors) {
    return customColors;
  }

  const base = DEFAULT_TOOTH_COLORS[status];
  if (!isSelected) {
    return base;
  }

  if (status === 'healthy') {
    return {
      fill: '#e0e7ff',
      accent: '#6366f1'
    };
  }

  return base;
}
