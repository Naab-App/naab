import type { CalendarView, RangeDays } from '@/@types/common/big-calendar';
import type { LanguagePreference } from '@/integrations/i18n/config';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';
import { setFieldIfChanged } from '@/stores/zustand-utils';
import type { ForegroundOverride } from '@/utils/common/apply-preferences';
import { snapCalendarZoom } from '@/utils/common/calendar-zoom';
import {
  getCanonicalTimeZone,
  getSystemTimeZone
} from '@/utils/common/time-zone';

export type FontSize = 'small' | 'medium' | 'large';
export type SidebarPreference = 'open' | 'closed' | 'remember';
export type UnsavedChangesBehaviour = 'ask' | 'discard';
type CalendarTimeZoneMode = 'system' | 'manual';

interface TableColumnPreference {
  columnId: string;
}

interface TablePreference {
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
  language: LanguagePreference;
  starredColors: string[];
  sidebar: SidebarPreference;
  sidebarLastOpen: boolean;
  hideNumbers: boolean;
  hideToothNumbers: boolean;
  queryPersistenceDisabled: boolean;
  showQueryDevtools: boolean;
  openCommandPaletteOnType: boolean;
  unsavedChangesBehaviour: UnsavedChangesBehaviour;
  calendarZoom: number;
  languageDetected: boolean;
  useVisits: boolean;
  alwaysShowNumpad: boolean;
}

interface DirtyAppearanceFields {
  language: boolean;
}

type SyncedAppearancePreferences = Omit<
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
  setAppearance: (appearance: Partial<AppearancePreferences>) => void;
  toggleStarredColor: (color: string) => void;
  updateStarredColor: (oldColor: string, newColor: string) => void;
  setDirtyField: (field: keyof DirtyAppearanceFields, isDirty: boolean) => void;
  setRemoteSyncPaused: (isPaused: boolean) => void;
  syncFromServer: (serverPreferences: ServerUserPreferences) => void;
}

const STORAGE_KEY = 'user-preferences';

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  primaryColor: '#2e6acd',
  foregroundOverride: 'auto',
  fontSize: 'medium',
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
    appearance.language,
    appearance.calendarZoom,
    appearance.useVisits ? '1' : '0'
  ].join('|');
}

const DEFAULT_DIRTY_FIELDS: DirtyAppearanceFields = {
  language: false
};

type LegacyPersistedAppearance = Partial<AppearancePreferences> & {
  darkColorScheme?: unknown;
  theme?: unknown;
  reduceMotion?: unknown;
};

function withoutLegacyAppearanceFields(
  appearance: LegacyPersistedAppearance | undefined
): Partial<AppearancePreferences> {
  if (!appearance) {
    return {};
  }

  const { darkColorScheme, theme, reduceMotion, ...rest } = appearance;
  void darkColorScheme;
  void theme;
  void reduceMotion;

  return rest;
}

function dedupeStarredColors(colors: string[]): string[] {
  const seen = new Set<string>();
  const next: string[] = [];

  for (const color of colors) {
    const key = color.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    next.push(color);
  }

  return next;
}

function mergeAppearance(
  base: AppearancePreferences,
  patch: Partial<AppearancePreferences> | undefined,
  options?: { fillDefaults?: boolean; languageDetected?: boolean }
): AppearancePreferences {
  const cleaned = withoutLegacyAppearanceFields(patch);
  const next: AppearancePreferences = { ...base, ...cleaned };

  if (patch?.starredColors !== undefined || options?.fillDefaults) {
    next.starredColors = dedupeStarredColors(
      patch?.starredColors ?? base.starredColors
    );
  }
  if (patch?.calendarZoom !== undefined || options?.fillDefaults) {
    next.calendarZoom = snapCalendarZoom(
      patch?.calendarZoom ?? base.calendarZoom
    );
  }
  if (options?.languageDetected !== undefined) {
    next.languageDetected = options.languageDetected;
  }

  return next;
}

function resolveCalendarTimeZone(
  calendar: Pick<CalendarPreferences, 'timeZone' | 'timeZoneMode'>
): string {
  const systemTimeZone = getSystemTimeZone();

  if (calendar.timeZoneMode === 'system') {
    return systemTimeZone;
  }

  return getCanonicalTimeZone(calendar.timeZone) ?? systemTimeZone;
}

function mergePersistedCalendar(
  current: CalendarPreferences,
  persisted: Partial<CalendarPreferences> | undefined
): CalendarPreferences {
  const timeZoneMode = persisted?.timeZoneMode === 'manual' ? 'manual' : 'system';

  return {
    ...current,
    ...persisted,
    timeZoneMode,
    timeZone: resolveCalendarTimeZone({
      timeZone: persisted?.timeZone ?? current.timeZone,
      timeZoneMode
    })
  };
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
            timeZone: resolveCalendarTimeZone({
              timeZone,
              timeZoneMode: mode
            }),
            timeZoneMode: mode
          }
        })),
      setAppearance: (appearance) =>
        set((state) => ({
          appearance: mergeAppearance(state.appearance, appearance)
        })),
      toggleStarredColor: (color) => {
        const key = color.toLowerCase();
        const current = get().appearance.starredColors;
        const starredColors = current.some((c) => c.toLowerCase() === key)
          ? current.filter((c) => c.toLowerCase() !== key)
          : [...current, color];

        set((state) => ({
          appearance: { ...state.appearance, starredColors }
        }));
      },
      updateStarredColor: (oldColor, newColor) => {
        const key = oldColor.toLowerCase();
        const starredColors = dedupeStarredColors(
          get().appearance.starredColors.map((c) =>
            c.toLowerCase() === key ? newColor : c
          )
        );

        set((state) => ({
          appearance: { ...state.appearance, starredColors }
        }));
      },
      setDirtyField: (field, isDirty) =>
        set((state) =>
          state.dirtyFields[field] === isDirty
            ? state
            : { dirtyFields: { ...state.dirtyFields, [field]: isDirty } }
        ),
      setRemoteSyncPaused: (isRemoteSyncPaused) =>
        setFieldIfChanged(set, 'isRemoteSyncPaused', isRemoteSyncPaused),
      syncFromServer: (serverPreferences) => {
        const syncKey = getServerUserPreferencesSyncKey(serverPreferences);
        const current = get();

        if (
          current.lastRemoteSyncUserId === serverPreferences.userId &&
          current.lastRemoteSyncKey === syncKey
        ) {
          return;
        }

        const serverAppearance = withoutLegacyAppearanceFields(
          serverPreferences.appearance
        );

        set((state) => ({
          appearance: mergeAppearance(state.appearance, {
            ...serverAppearance,
            language: state.dirtyFields.language
              ? state.appearance.language
              : (serverAppearance.language ?? state.appearance.language),
            calendarZoom:
              serverAppearance.calendarZoom ?? state.appearance.calendarZoom,
            starredColors:
              serverAppearance.starredColors ?? state.appearance.starredColors
          }),
          calendar: mergePersistedCalendar(
            state.calendar,
            serverPreferences.calendar
          ),
          dirtyFields: DEFAULT_DIRTY_FIELDS,
          lastRemoteSyncUserId: serverPreferences.userId,
          lastRemoteSyncKey: syncKey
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

        return {
          ...currentState,
          calendar: mergePersistedCalendar(
            currentState.calendar,
            persisted?.calendar
          ),
          appearance: mergeAppearance(
            DEFAULT_APPEARANCE,
            persisted?.appearance,
            {
              fillDefaults: true,
              languageDetected:
                persisted?.appearance?.languageDetected ??
                persisted?.appearance !== undefined
            }
          ),
          dirtyFields: {
            ...DEFAULT_DIRTY_FIELDS,
            ...persisted?.dirtyFields
          }
        };
      }
    }
  )
);
