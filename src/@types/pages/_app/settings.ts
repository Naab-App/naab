import type { LanguagePreference } from '@/integrations/i18n/config';
import type { Icon } from '@phosphor-icons/react';
import type { FontSize, ThemeMode } from '@/stores/user-preferences';

export type SettingsTab =
  | 'profile'
  | 'appearance'
  | 'notifications'
  | 'security'
  | 'billing'
  | 'clinic';

export interface ColorOption {
  value: string;
  label: string;
}

export interface FontSizeOption {
  value: FontSize;
  labelKey: string;
}

export interface ThemeModeOption {
  value: ThemeMode;
  labelKey: string;
  descriptionKey: string;
}

export interface LanguageOption {
  value: LanguagePreference;
  labelKey: string;
  nativeLabel: string;
  countryCode?: string;
  icon?: Icon;
}

export type BillingPlanId = 'starter' | 'professional' | 'enterprise';

export interface BillingPlan {
  id: BillingPlanId;
  nameKey: string;
  descriptionKey: string;
  price: number;
  priceAnnual?: number;
  branchesLimit: number;
  dentistsLimit: number;
  patientsLimit: number;
  isCurrent: boolean;
  actionLabelKey: string;
  actionDisabled?: boolean;
}
