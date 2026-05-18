import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { literalUnion } from "../lib/validators";

export const languagePreferenceValidator = literalUnion(["en", "ar", "system"]);

export const foregroundOverrideValidator = literalUnion([
  "auto",
  "dark",
  "light",
]);

export const unsavedChangesBehaviourValidator = literalUnion([
  "ask",
  "discard",
]);

export const sidebarPreferenceValidator = literalUnion([
  "open",
  "closed",
  "remember",
]);

export const themeModeValidator = literalUnion(["light", "dark", "system"]);

export const fontSizeValidator = literalUnion(["small", "medium", "large"]);

export const calendarViewValidator = literalUnion(["range", "month", "doctor"]);

export const calendarRangeDaysValidator = literalUnion([1, 2, 3, 4, 5, 6, 7]);

export const calendarTimeZoneModeValidator = literalUnion(["system", "manual"]);

export const tableColumnPreferenceValidator = v.object({
  columnId: v.string(),
  visible: v.optional(v.boolean()),
});

type SanitizedTablePreferences = Record<
  string,
  { columnOrder: Array<{ columnId: string }> }
>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Strips deprecated `visible` from stored/API table preferences so clients only
 * ever see column order. Kept optional on the validator for existing DB documents.
 */
export function tablePreferencesWithoutColumnVisibility(
  tablePreferences:
    | NonNullable<Doc<"userPreferences">["tablePreferences"]>
    | null
    | undefined,
): SanitizedTablePreferences {
  const sanitized: SanitizedTablePreferences = {};

  if (!isRecord(tablePreferences)) {
    return sanitized;
  }

  for (const [tableId, preference] of Object.entries(tablePreferences)) {
    if (!isRecord(preference) || !Array.isArray(preference.columnOrder)) {
      continue;
    }

    sanitized[tableId] = {
      columnOrder: preference.columnOrder
        .filter(
          (column): column is { columnId: string } =>
            isRecord(column) && typeof column.columnId === "string",
        )
        .map((column) => ({
          columnId: column.columnId,
        })),
    };
  }

  return sanitized;
}

export const tablePreferenceValidator = v.object({
  columnOrder: v.array(tableColumnPreferenceValidator),
});

export const tablePreferencesValidator = v.record(
  v.string(),
  tablePreferenceValidator,
);

export const USER_PREFERENCE_DEFAULTS = {
  appearance: {
    primaryColor: "#2e6acd",
    foregroundOverride: "auto",
    fontSize: "medium",
    theme: "light",
    language: "ar",
    starredColors: [],
    sidebar: "open",
    sidebarLastOpen: true,
    hideNumbers: false,
    openCommandPaletteOnType: true,
    reduceMotion: false,
    unsavedChangesBehaviour: "ask",
    calendarZoom: 1,
    useVisits: true,
    alwaysShowNumpad: false,
  },
  calendar: {
    view: "month",
    rangeDays: 1,
    timeZone: "UTC",
    timeZoneMode: "system",
  },
  tablePreferences: {},
} as const;
