import type { ToothColorPalette } from '@/components/common/teeth-schema/treatment-colors';
import type { ToothStatus } from '@/components/common/teeth-schema/types';

const DEFAULT_TOOTH_COLORS: Record<ToothStatus, ToothColorPalette> = {
  healthy: { fill: 'white', accent: '#a5b1c0' },
  warning: { fill: '#fef3c7', accent: '#f59e0b' },
  danger: { fill: '#fee2e2', accent: '#ef4444' }
};

const SELECTED_HEALTHY_TOOTH_COLORS: ToothColorPalette = {
  fill: 'var(--primary-light)',
  accent: 'var(--primary)'
};

export function getToothColors(
  status: ToothStatus = 'healthy',
  isSelected = false,
  customColors?: ToothColorPalette
): ToothColorPalette {
  if (customColors) return customColors;
  if (isSelected && status === 'healthy') return SELECTED_HEALTHY_TOOTH_COLORS;

  return DEFAULT_TOOTH_COLORS[status];
}
