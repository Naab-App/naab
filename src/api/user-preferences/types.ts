import type { Locale } from '@/integrations/i18n/config';

import type { FontSize, ThemeMode } from '@/stores/user-preferences';

export interface TableColumnPreference {
  columnId: string;
  visible: boolean;
}

export interface TablePreference {
  columnOrder: TableColumnPreference[];
}

export interface TablePreferences {
  [tableId: string]: TablePreference;
}

export interface UserPreferencesResponse {
  id: string;
  userId: string;
  language: Locale;
  fontSize: FontSize;
  primaryColor: string;
  theme: ThemeMode;
  starredColors: string[];
  tablePreferences: TablePreferences;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserPreferencesRequest {
  language?: Locale;
  fontSize?: FontSize;
  primaryColor?: string;
  theme?: ThemeMode;
  starredColors?: string[];
  tablePreferences?: TablePreferences;
}
