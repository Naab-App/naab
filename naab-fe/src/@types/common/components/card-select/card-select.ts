import type { ComponentPropsWithoutRef, ComponentType } from 'react';

export type CardSelectVariant = 'default' | 'danger';

export interface CardSelectOption<T extends string> {
  value: T;
  label: string;
  icon?: ComponentType<{ className?: string }>;
  variant?: CardSelectVariant;
}

interface CardSelectOwnProps<T extends string> {
  options: CardSelectOption<T>[];
  value?: T | null;
  defaultValue?: T;
  onChange?: (value: T) => void;
  disabled?: boolean;
  className?: string;
  error?: boolean;
}

export type CardSelectProps<T extends string> = CardSelectOwnProps<T> &
  Omit<ComponentPropsWithoutRef<'fieldset'>, 'onChange' | 'children'>;
