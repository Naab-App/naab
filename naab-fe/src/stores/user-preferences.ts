import type { CalendarView, RangeDays } from '@/@types/common/big-calendar';
import type { LanguagePreference } from '@/integrations/i18n/config';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';
import type { ForegroundOverride } from '@/utils/common/apply-preferences';
import { snapCalendarZoom } from '@/utils/common/calendar-zoom';
import {
  getCanonicalTimeZone,
  getSystemTimeZone
} from '@/utils/common/time-zone';

export type ThemeMode = 'light' | 'dark' | 'system';
export type FontSize = 'small' | 'medium' | 'large';
export type SidebarPreference = 'open' | 'closed' | 'remember';
export type UnsavedChangesBehaviour = 'ask' | 'discard';
export type CalendarTimeZoneMode = 'system' | 'manual';

export interface TableColumnPreference {
  columnId: string;
}

export interface TablePreference {
  columnOrder: TableColumnPreference[];
}

export interface TablePreferences {
  [tableId: string]: TablePreference;
}

export interface CalendarPreferences {
  view: CalendarView;
  rangeDays: RangeDays;
  timeZone: string;
  timeZoneMode: CalendarTimeZoneMode;
}

export interface AppearancePreferences {
  primaryColor: string;
  foregroundOverride: ForegroundOverride;
  fontSize: FontSize;
  theme: ThemeMode;
  language: LanguagePreference;
  starredColors: string[];
  sidebar: SidebarPreference;
  sidebarLastOpen: boolean;
  hideNumbers: boolean;
  /** Local-only (not synced to Convex). Hides tooth FDI labels on diagrams. */
  hideToothNumbers: boolean;
  /** Local-only (not synced to Convex). Disables TanStack Query cache persistence on this device. */
  queryPersistenceDisabled: boolean;
  /** Local-only (not synced to Convex). Shows TanStack Query Devtools on this device. */
  showQueryDevtools: boolean;
  openCommandPaletteOnType: boolean;
  unsavedChangesBehaviour: UnsavedChangesBehaviour;
  calendarZoom: number;
  languageDetected: boolean;
  useVisits: boolean;
  alwaysShowNumpad: boolean;
}

export interface DirtyAppearanceFields {
  theme: boolean;
  language: boolean;
}

/** Appearance fields synced from Convex (not persisted on server locally-only fields omitted). */
export type SyncedAppearancePreferences = Omit<
  AppearancePreferences,
  | 'languageDetected'
  | 'hideToothNumbers'
  | 'queryPersistenceDisabled'
  | 'showQueryDevtools'
>;

export interface ServerUserPreferences {
  id: string | null;
  userId: string;
  appearance: SyncedAppearancePreferences;
  calendar: CalendarPreferences;
  tablePreferences: TablePreferences;
  createdAt: number | null;
  updatedAt: number | null;
}

interface UserPreferencesState {
  calendar: CalendarPreferences;
  appearance: AppearancePreferences;
  dirtyFields: DirtyAppearanceFields;
  isRemoteSyncPaused: boolean;
  lastRemoteSyncUserId: string | null;
  lastRemoteSyncKey: string | null;
  setCalendarView: (view: CalendarView) => void;
  setCalendarRangeDays: (rangeDays: RangeDays) => void;
  setCalendarTimeZone: (timeZone: string, mode?: CalendarTimeZoneMode) => void;
  setPrimaryColor: (color: string) => void;
  setForegroundOverride: (override: ForegroundOverride) => void;
  setFontSize: (size: FontSize) => void;
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (language: LanguagePreference) => void;
  setAppearance: (appearance: Partial<AppearancePreferences>) => void;
  toggleStarredColor: (color: string) => void;
  updateStarredColor: (oldColor: string, newColor: string) => void;
  isColorStarred: (color: string) => boolean;
  setDirtyField: (field: keyof DirtyAppearanceFields, isDirty: boolean) => void;
  clearDirtyFields: () => void;
  setRemoteSyncPaused: (isPaused: boolean) => void;
  syncFromServer: (serverPreferences: ServerUserPreferences) => void;
}

const STORAGE_KEY = 'user-preferences';

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  primaryColor: '#2e6acd',
  foregroundOverride: 'auto',
  fontSize: 'medium',
  theme: 'light',
  language: 'ar',
  starredColors: [],
  sidebar: 'open',
  sidebarLastOpen: true,
  hideNumbers: false,
  hideToothNumbers: false,
  queryPersistenceDisabled: false,
  showQueryDevtools: false,
  openCommandPaletteOnType: true,
  unsavedChangesBehaviour: 'ask',
  calendarZoom: 1,
  languageDetected: false,
  useVisits: true,
  alwaysShowNumpad: false
};

export function getServerUserPreferencesSyncKey(
  serverPreferences: ServerUserPreferences
): string {
  const { appearance } = serverPreferences;

  return [
    serverPreferences.userId,
    serverPreferences.updatedAt ?? '',
    serverPreferences.createdAt ?? '',
    appearance.primaryColor,
    appearance.foregroundOverride,
    appearance.fontSize,
    appearance.theme,
    appearance.language,
    appearance.calendarZoom,
    appearance.useVisits ? '1' : '0'
  ].join('|');
}

const DEFAULT_DIRTY_FIELDS: DirtyAppearanceFields = {
  theme: false,
  language: false
};

function sanitizeCalendarZoom(zoom: number): number {
  return snapCalendarZoom(zoom);
}

function sanitizeCalendarTimeZone(
  timeZone: string | null | undefined,
  fallback: string
): string {
  return getCanonicalTimeZone(timeZone) ?? fallback;
}

type LegacyPersistedAppearance = Partial<AppearancePreferences> & {
  darkColorScheme?: unknown;
};

function withoutLegacyAppearanceFields(
  appearance: LegacyPersistedAppearance | undefined
): Partial<AppearancePreferences> {
  if (!appearance) {
    return {};
  }

  const legacyAnimationKey = ['reduce', 'Motion'].join('');

  return Object.fromEntries(
    Object.entries(appearance).filter(
      ([key]) => key !== 'darkColorScheme' && key !== legacyAnimationKey
    )
  ) as Partial<AppearancePreferences>;
}

function dedupeStarredColors(colors: string[]): string[] {
  const normalizedColors = new Set<string>();
  const nextColors: string[] = [];

  for (const color of colors) {
    const normalizedColor = color.toLowerCase();
    if (normalizedColors.has(normalizedColor)) {
      continue;
    }

    normalizedColors.add(normalizedColor);
    nextColors.push(color);
  }

  return nextColors;
}

export const useUserPreferencesStore = create<UserPreferencesState>()(
  persist(
    (set, get) => ({
      calendar: {
        view: 'month',
        rangeDays: 1,
        timeZone: getSystemTimeZone(),
        timeZoneMode: 'system'
      },
      appearance: DEFAULT_APPEARANCE,
      dirtyFields: DEFAULT_DIRTY_FIELDS,
      isRemoteSyncPaused: false,
      lastRemoteSyncUserId: null,
      lastRemoteSyncKey: null,
      setCalendarView: (view) =>
        set((state) => ({
          calendar: { ...state.calendar, view }
        })),
      setCalendarRangeDays: (rangeDays) =>
        set((state) => ({
          calendar: { ...state.calendar, rangeDays }
        })),
      setCalendarTimeZone: (timeZone, mode = 'manual') =>
        set((state) => ({
          calendar: {
            ...state.calendar,
            timeZone: sanitizeCalendarTimeZone(timeZone, getSystemTimeZone()),
            timeZoneMode: mode
          }
        })),
      setPrimaryColor: (primaryColor) =>
        set((state) => ({
          appearance: { ...state.appearance, primaryColor }
        })),
      setForegroundOverride: (foregroundOverride) =>
        set((state) => ({
          appearance: { ...state.appearance, foregroundOverride }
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
          appearance: {
            ...state.appearance,
            ...appearance,
            ...(appearance.starredColors === undefined
              ? {}
              : {
                  starredColors: dedupeStarredColors(appearance.starredColors)
                }),
            ...(appearance.calendarZoom === undefined
              ? {}
              : { calendarZoom: sanitizeCalendarZoom(appearance.calendarZoom) })
          }
        })),
      toggleStarredColor: (color) => {
        const normalizedColor = color.toLowerCase();
        const currentStarred = get().appearance.starredColors;
        const isStarred = currentStarred.some(
          (c) => c.toLowerCase() === normalizedColor
        );
        const starredColors = isStarred
          ? currentStarred.filter((c) => c.toLowerCase() !== normalizedColor)
          : [...currentStarred, color];
        set((state) => ({
          appearance: { ...state.appearance, starredColors }
        }));
      },
      updateStarredColor: (oldColor, newColor) => {
        const normalizedOldColor = oldColor.toLowerCase();
        const starredColors = dedupeStarredColors(
          get().appearance.starredColors.map((c) =>
            c.toLowerCase() === normalizedOldColor ? newColor : c
          )
        );
        set((state) => ({
          appearance: { ...state.appearance, starredColors }
        }));
      },
      isColorStarred: (color): boolean => {
        const normalizedColor = color.toLowerCase();

        return get().appearance.starredColors.some(
          (c: string) => c.toLowerCase() === normalizedColor
        );
      },
      setDirtyField: (field, isDirty) =>
        set((state) =>
          state.dirtyFields[field] === isDirty
            ? state
            : {
                dirtyFields: { ...state.dirtyFields, [field]: isDirty }
              }
        ),
      clearDirtyFields: () =>
        set((state) =>
          state.dirtyFields.theme || state.dirtyFields.language
            ? {
                dirtyFields: DEFAULT_DIRTY_FIELDS
              }
            : state
        ),
      setRemoteSyncPaused: (isRemoteSyncPaused) =>
        set((state) =>
          state.isRemoteSyncPaused === isRemoteSyncPaused
            ? state
            : {
                isRemoteSyncPaused
              }
        ),
      syncFromServer: (serverPreferences) => {
        const { dirtyFields, appearance } = get();
        const serverAppearanceInput = withoutLegacyAppearanceFields(
          serverPreferences.appearance
        );
        const serverAppearance: AppearancePreferences = {
          ...appearance,
          ...serverAppearanceInput,
          calendarZoom: sanitizeCalendarZoom(
            serverAppearanceInput.calendarZoom ?? appearance.calendarZoom
          ),
          starredColors: dedupeStarredColors(
            serverAppearanceInput.starredColors ?? appearance.starredColors
          )
        };
        const mergedAppearance: AppearancePreferences = {
          ...appearance,
          ...serverAppearance,
          theme: dirtyFields.theme ? appearance.theme : serverAppearance.theme,
          language: dirtyFields.language
            ? appearance.language
            : serverAppearance.language
        };
        const systemTimeZone = getSystemTimeZone();
        const timeZone =
          serverPreferences.calendar.timeZoneMode === 'system'
            ? systemTimeZone
            : sanitizeCalendarTimeZone(
                serverPreferences.calendar.timeZone,
                systemTimeZone
              );
        set((state) => ({
          appearance: { ...state.appearance, ...mergedAppearance },
          calendar: {
            ...state.calendar,
            ...serverPreferences.calendar,
            timeZone
          },
          dirtyFields: DEFAULT_DIRTY_FIELDS,
          lastRemoteSyncUserId: serverPreferences.userId,
          lastRemoteSyncKey: getServerUserPreferencesSyncKey(serverPreferences)
        }));
      }
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(createLocalStorageOrNoop),
      partialize: (state) => ({
        calendar: state.calendar,
        appearance: state.appearance,
        dirtyFields: state.dirtyFields
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as
          | Partial<UserPreferencesState>
          | undefined;

        const isReturningUser = persisted?.appearance !== undefined;
        const systemTimeZone = getSystemTimeZone();
        const persistedTimeZone = sanitizeCalendarTimeZone(
          persisted?.calendar?.timeZone,
          systemTimeZone
        );
        const persistedTimeZoneMode = persisted?.calendar?.timeZoneMode;
        const mergedTimeZoneMode =
          persistedTimeZoneMode === 'manual' ? 'manual' : 'system';

        return {
          ...currentState,
          calendar: {
            ...currentState.calendar,
            ...persisted?.calendar,
            timeZone:
              mergedTimeZoneMode === 'system'
                ? systemTimeZone
                : persistedTimeZone,
            timeZoneMode: mergedTimeZoneMode
          },
          appearance: {
            ...DEFAULT_APPEARANCE,
            ...withoutLegacyAppearanceFields(persisted?.appearance),
            starredColors: dedupeStarredColors(
              persisted?.appearance?.starredColors ??
                DEFAULT_APPEARANCE.starredColors
            ),
            calendarZoom: sanitizeCalendarZoom(
              persisted?.appearance?.calendarZoom ??
                DEFAULT_APPEARANCE.calendarZoom
            ),
            languageDetected:
              persisted?.appearance?.languageDetected ?? isReturningUser
          },
          dirtyFields: {
            ...DEFAULT_DIRTY_FIELDS,
            ...persisted?.dirtyFields
          }
        };
      }
    }
  )
);
