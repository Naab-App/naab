import type { CalendarView, RangeDays } from '@/@types/common/big-calendar';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Locale } from '@/integrations/i18n/config';

export type ThemeMode = 'light' | 'dark' | 'system';
export type FontSize = 'small' | 'medium' | 'large';

interface CalendarPreferences {
  view: CalendarView;
  rangeDays: RangeDays;
}

interface AppearancePreferences {
  primaryColor: string;
  fontSize: FontSize;
  theme: ThemeMode;
  language: Locale;
}

interface UserPreferencesState {
  calendar: CalendarPreferences;
  appearance: AppearancePreferences;
  setCalendarView: (view: CalendarView) => void;
  setCalendarRangeDays: (rangeDays: RangeDays) => void;
  setPrimaryColor: (color: string) => void;
  setFontSize: (size: FontSize) => void;
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (language: Locale) => void;
  setAppearance: (appearance: Partial<AppearancePreferences>) => void;
}

const STORAGE_KEY = 'user-preferences';

const DEFAULT_APPEARANCE: AppearancePreferences = {
  primaryColor: '#2e6acd',
  fontSize: 'medium',
  theme: 'light',
  language: 'ar'
};

export const useUserPreferencesStore = create<UserPreferencesState>()(
  persist(
    (set) => ({
      calendar: {
        view: 'month',
        rangeDays: 1
      },
      appearance: DEFAULT_APPEARANCE,
      setCalendarView: (view) =>
        set((state) => ({
          calendar: { ...state.calendar, view }
        })),
      setCalendarRangeDays: (rangeDays) =>
        set((state) => ({
          calendar: { ...state.calendar, rangeDays }
        })),
      setPrimaryColor: (primaryColor) =>
        set((state) => ({
          appearance: { ...state.appearance, primaryColor }
        })),
      setFontSize: (fontSize) =>
        set((state) => ({
          appearance: { ...state.appearance, fontSize }
        })),
      setTheme: (theme) =>
        set((state) => ({
          appearance: { ...state.appearance, theme }
        })),
      setLanguage: (language) =>
        set((state) => ({
          appearance: { ...state.appearance, language }
        })),
      setAppearance: (appearance) =>
        set((state) => ({
          appearance: { ...state.appearance, ...appearance }
        }))
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        calendar: state.calendar,
        appearance: state.appearance
      })
    }
  )
);

