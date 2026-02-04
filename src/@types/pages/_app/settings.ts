import type { Locale } from '@/integrations/i18n/config';

import type {
  FontSize,
  SidebarPreference,
  ThemeMode
} from '@/stores/user-preferences';

export type SettingsTab =
  | 'profile'
  | 'appearance'
  | 'notifications'
  | 'security'
  | 'billing'
  | 'clinic';

export interface AppearanceSettings {
  primaryColor: string;
  fontSize: FontSize;
  theme: ThemeMode;
  language: Locale;
  sidebar: SidebarPreference;
}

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
  value: Locale;
  labelKey: string;
  nativeLabel: string;
  countryCode: string;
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
}

export type InvoiceStatus = 'paid' | 'pending' | 'failed';

export interface Invoice {
  id: string;
  name: string;
  billingDate: string;
  plan: BillingPlanId;
  users: number;
  status: InvoiceStatus;
  amount: number;
}
