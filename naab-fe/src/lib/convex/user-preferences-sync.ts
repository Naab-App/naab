import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import type {
  UpdateUserPreferencesPatch,
  UpdateUserPreferencesRequest,
  UpdateUserPreferencesResponse
} from '@/lib/convex/data/user-preferences/types';
import type {
  AppearancePreferences,
  CalendarPreferences,
  TablePreferences
} from '@/stores/user-preferences';
import { useUserPreferencesStore } from '@/stores/user-preferences';

let pendingUserPreferencesUpdate: UpdateUserPreferencesPatch = {};
let pendingUserPreferencesTimeoutId: number | null = null;

function hasPendingValues(update: UpdateUserPreferencesPatch): boolean {
  return Object.values(update).some((value) => value !== undefined);
}

function mergeUserPreferencesUpdate(
  base: UpdateUserPreferencesPatch,
  update: UpdateUserPreferencesPatch
): UpdateUserPreferencesPatch {
  const mergedTablePreferences =
    base.tablePreferences || update.tablePreferences
      ? {
          ...(base.tablePreferences ?? {}),
          ...(update.tablePreferences ?? {})
        }
      : undefined;

  return {
    ...base,
    ...update,
    ...(mergedTablePreferences === undefined
      ? {}
      : { tablePreferences: mergedTablePreferences })
  };
}

async function runUserPreferencesUpdate(
  update: UpdateUserPreferencesPatch
): Promise<void> {
  if (!hasPendingValues(update)) {
    return;
  }

  await updateUserPreferences(update);
}

function clearScheduledUserPreferencesUpdate(): void {
  if (pendingUserPreferencesTimeoutId === null) {
    return;
  }

  window.clearTimeout(pendingUserPreferencesTimeoutId);
  pendingUserPreferencesTimeoutId = null;
}

async function updateUserPreferences(
  body: UpdateUserPreferencesRequest
): Promise<UpdateUserPreferencesResponse> {
  return await requireConvexClient().mutation(
    convexApi.userPreferences.updateMy,
    body
  );
}

export function buildAppearancePreferencesUpdate(
  appearance: AppearancePreferences
): UpdateUserPreferencesPatch {
  return {
    language: appearance.language,
    primaryColor: appearance.primaryColor,
    foregroundOverride: appearance.foregroundOverride,
    fontSize: appearance.fontSize,
    starredColors: appearance.starredColors,
    sidebar: appearance.sidebar,
    sidebarLastOpen: appearance.sidebarLastOpen,
    hideNumbers: appearance.hideNumbers,
    openCommandPaletteOnType: appearance.openCommandPaletteOnType,
    unsavedChangesBehaviour: appearance.unsavedChangesBehaviour,
    calendarZoom: appearance.calendarZoom,
    useVisits: appearance.useVisits,
    alwaysShowNumpad: appearance.alwaysShowNumpad,
    aiAssistantPanelExpanded: appearance.aiAssistantPanelExpanded
  };
}

export function persistAiAssistantPanelExpanded(isExpanded: boolean): void {
  useUserPreferencesStore.getState().setAppearance({
    aiAssistantPanelExpanded: isExpanded
  });
  scheduleUserPreferencesUpdate(
    buildAppearancePreferencesUpdate(
      useUserPreferencesStore.getState().appearance
    )
  );
}

export function buildCalendarPreferencesUpdate(
  calendar: CalendarPreferences
): UpdateUserPreferencesPatch {
  return {
    calendarView: calendar.view,
    calendarRangeDays: calendar.rangeDays,
    calendarTimeZone: calendar.timeZone,
    calendarTimeZoneMode: calendar.timeZoneMode
  };
}

export function buildTablePreferencesUpdate(
  tablePreferences: TablePreferences
): UpdateUserPreferencesPatch {
  const nextTablePreferences: NonNullable<
    UpdateUserPreferencesRequest['tablePreferences']
  > = {};

  for (const [tableId, preference] of Object.entries(tablePreferences)) {
    nextTablePreferences[tableId] = {
      columnOrder: preference.columnOrder.map((column) => ({
        columnId: column.columnId
      }))
    };
  }

  return {
    tablePreferences: nextTablePreferences
  };
}

export function scheduleUserPreferencesUpdate(
  update: UpdateUserPreferencesPatch,
  waitMs = 250
): void {
  pendingUserPreferencesUpdate = mergeUserPreferencesUpdate(
    pendingUserPreferencesUpdate,
    update
  );

  clearScheduledUserPreferencesUpdate();
  pendingUserPreferencesTimeoutId = window.setTimeout(() => {
    const nextUpdate = pendingUserPreferencesUpdate;
    pendingUserPreferencesUpdate = {};
    pendingUserPreferencesTimeoutId = null;

    void runUserPreferencesUpdate(nextUpdate).catch(() => {
      pendingUserPreferencesUpdate = mergeUserPreferencesUpdate(
        nextUpdate,
        pendingUserPreferencesUpdate
      );
    });
  }, waitMs);
}

export async function commitUserPreferencesUpdate(
  update: UpdateUserPreferencesPatch
): Promise<void> {
  const nextUpdate = mergeUserPreferencesUpdate(
    pendingUserPreferencesUpdate,
    update
  );

  pendingUserPreferencesUpdate = {};
  clearScheduledUserPreferencesUpdate();

  await runUserPreferencesUpdate(nextUpdate);
}
