import type { LanguagePreference } from '@/integrations/i18n/config';
import type { Icon } from '@phosphor-icons/react';
import type { FontSize } from '@/stores/user-preferences';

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

export interface LanguageOption {
  value: LanguagePreference;
  labelKey: string;
  nativeLabel: string;
  countryCode?: string;
  icon?: Icon;
}

import type { BillingPlanId } from '@naab/shared/subscriptions';

export type { BillingPlanId };

export interface BillingPlan {
  id: BillingPlanId;
  nameKey: string;
  descriptionKey: string;
  price: number;
  priceAnnual?: number;
  isCurrent: boolean;
  actionLabelKey: string;
  actionDisabled?: boolean;
}
