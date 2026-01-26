import type { CalendarView, RangeDays } from '@/@types/common/big-calendar';
import type { Locale } from '@/integrations/i18n/config';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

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
  starredColors: string[];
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
  toggleStarredColor: (color: string) => void;
  updateStarredColor: (oldColor: string, newColor: string) => void;
  isColorStarred: (color: string) => boolean;
}

const STORAGE_KEY = 'user-preferences';

const DEFAULT_APPEARANCE: AppearancePreferences = {
  primaryColor: '#2e6acd',
  fontSize: 'medium',
  theme: 'light',
  language: 'ar',
  starredColors: []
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
        })),
      toggleStarredColor: (color) =>
        set((state) => {
          const normalizedColor = color.toLowerCase();
          const currentStarred = state.appearance.starredColors;
          const isStarred = currentStarred.some(
            (c) => c.toLowerCase() === normalizedColor
          );
          const starredColors = isStarred
            ? currentStarred.filter((c) => c.toLowerCase() !== normalizedColor)
            : [...currentStarred, color];
          return {
            appearance: { ...state.appearance, starredColors }
          };
        }),
      updateStarredColor: (oldColor, newColor) =>
        set((state) => {
          const normalizedOldColor = oldColor.toLowerCase();
          const starredColors = state.appearance.starredColors.map((c) =>
            c.toLowerCase() === normalizedOldColor ? newColor : c
          );
          return {
            appearance: { ...state.appearance, starredColors }
          };
        }),
      isColorStarred: (color): boolean => {
        const state = useUserPreferencesStore.getState();
        const normalizedColor = color.toLowerCase();
        return state.appearance.starredColors.some(
          (c: string) => c.toLowerCase() === normalizedColor
        );
      }
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        calendar: state.calendar,
        appearance: state.appearance
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<UserPreferencesState> | undefined;
        return {
          ...currentState,
          calendar: {
            ...currentState.calendar,
            ...persisted?.calendar
          },
          appearance: {
            ...DEFAULT_APPEARANCE,
            ...persisted?.appearance
          }
        };
      }
    }
  )
);
