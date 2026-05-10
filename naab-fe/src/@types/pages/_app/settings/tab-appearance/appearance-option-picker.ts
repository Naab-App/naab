import type { ReactNode } from 'react';

export interface AppearancePickerOption {
  value: string;
  label: string;
  icon?: ReactNode;
}
