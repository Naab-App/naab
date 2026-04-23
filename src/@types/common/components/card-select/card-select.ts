import type { ComponentType } from 'react';

export type CardSelectVariant = 'default' | 'danger';

export interface CardSelectOption<T extends string> {
  value: T;
  label: string;
  icon?: ComponentType<{ className?: string }>;
  variant?: CardSelectVariant;
}
