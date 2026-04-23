import type { Icon } from '@phosphor-icons/react';

export interface KpiCardData {
  titleKey: string;
  descriptionKey: string;
  value: string;
  icon: Icon;
  change: {
    value: string;
    type: 'increase' | 'decrease';
  };
}
