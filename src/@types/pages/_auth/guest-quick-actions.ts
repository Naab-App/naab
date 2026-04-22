import type { Locale } from '@/integrations/i18n/config';
import type {
  AppearancePreferences,
  DirtyAppearanceFields
} from '@/stores/user-preferences';

export interface PersistedGlobalSettings {
  direction: 'ltr' | 'rtl';
  language: Locale;
}

export interface PersistedStore<TState> {
  state: TState;
  version?: number;
}

export interface PersistedUserPreferences {
  appearance?: Partial<AppearancePreferences>;
  dirtyFields?: Partial<DirtyAppearanceFields>;
}
