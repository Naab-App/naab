import type { Locale } from '@/integrations/i18n/config';

import type { FontSize, ThemeMode } from '@/stores/user-preferences';

export interface UserPreferencesResponse {
  id: string;
  userId: string;
  language: Locale;
  fontSize: FontSize;
  primaryColor: string;
  theme: ThemeMode;
  starredColors: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserPreferencesRequest {
  language?: Locale;
  fontSize?: FontSize;
  primaryColor?: string;
  theme?: ThemeMode;
  starredColors?: string[];
}
