import type { ToothColorPalette } from '@/@types/common/components/teeth-schema/treatment-colors';
import type { ToothStatus } from '@/@types/common/components/teeth-schema/types';

export { DEFAULT_TOOTH_SVG_STYLE } from '@/constants/common/tooth-schema';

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

  if (isSelected && status === 'healthy') {
    return {
      fill: 'var(--primary-light)',
      accent: 'var(--primary)'
    };
  }

  return DEFAULT_TOOTH_COLORS[status];
}
