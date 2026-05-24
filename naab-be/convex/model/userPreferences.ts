import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { AuthedMutationCtx, AuthedQueryCtx } from "../functions";
import { literalUnion } from "../lib/validators";

type UserPreferenceDoc = Doc<"userPreferences">;
type UserPreferenceDbCtx =
  | Pick<AuthedQueryCtx, "db">
  | Pick<AuthedMutationCtx, "db">;
type UpdateMyUserPreferencesCtx = Pick<AuthedMutationCtx, "db" | "userId">;

export type UpdateMyUserPreferencesArgs = {
  language?: Doc<"userPreferences">["language"];
  primaryColor?: string;
  foregroundOverride?: Doc<"userPreferences">["foregroundOverride"];
  fontSize?: Doc<"userPreferences">["fontSize"];
  theme?: Doc<"userPreferences">["theme"];
  starredColors?: string[];
  sidebar?: Doc<"userPreferences">["sidebar"];
  sidebarLastOpen?: boolean;
  hideNumbers?: boolean;
  openCommandPaletteOnType?: boolean;
  reduceMotion?: boolean;
  unsavedChangesBehaviour?: Doc<"userPreferences">["unsavedChangesBehaviour"];
  calendarZoom?: number;
  useVisits?: boolean;
  alwaysShowNumpad?: boolean;
  calendarView?: Doc<"userPreferences">["calendarView"];
  calendarRangeDays?: Doc<"userPreferences">["calendarRangeDays"];
  calendarTimeZone?: string;
  calendarTimeZoneMode?: Doc<"userPreferences">["calendarTimeZoneMode"];
  tablePreferences?: Doc<"userPreferences">["tablePreferences"];
};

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

export const themeModeValidator = v.literal("light");

export function normalizeThemeMode(
  _theme: string | null | undefined,
): "light" {
  return "light";
}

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

function defaultUserPreferenceDocument(userId: Id<"users">) {
  const { appearance, calendar, tablePreferences } = USER_PREFERENCE_DEFAULTS;

  return {
    userId,
    language: appearance.language,
    primaryColor: appearance.primaryColor,
    foregroundOverride: appearance.foregroundOverride,
    fontSize: appearance.fontSize,
    theme: appearance.theme,
    starredColors: [...appearance.starredColors],
    sidebar: appearance.sidebar,
    sidebarLastOpen: appearance.sidebarLastOpen,
    hideNumbers: appearance.hideNumbers,
    openCommandPaletteOnType: appearance.openCommandPaletteOnType,
    reduceMotion: appearance.reduceMotion,
    unsavedChangesBehaviour: appearance.unsavedChangesBehaviour,
    calendarZoom: appearance.calendarZoom,
    useVisits: appearance.useVisits,
    alwaysShowNumpad: appearance.alwaysShowNumpad,
    calendarView: calendar.view,
    calendarRangeDays: calendar.rangeDays,
    calendarTimeZone: calendar.timeZone,
    calendarTimeZoneMode: calendar.timeZoneMode,
    tablePreferences: { ...tablePreferences },
  };
}

export async function getStoredUserPreferences(
  ctx: UserPreferenceDbCtx,
  userId: Id<"users">,
): Promise<UserPreferenceDoc | null> {
  const preferences = await ctx.db
    .query("userPreferences")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  return (
    preferences
      .slice()
      .sort((left, right) => {
        const leftUpdatedAt = left.updatedAt ?? left._creationTime;
        const rightUpdatedAt = right.updatedAt ?? right._creationTime;

        if (leftUpdatedAt !== rightUpdatedAt) {
          return rightUpdatedAt - leftUpdatedAt;
        }

        return right._creationTime - left._creationTime;
      })[0] ?? null
  );
}

export function toPreferenceResponse(
  userId: Id<"users">,
  preferences: UserPreferenceDoc | null,
) {
  const defaults = USER_PREFERENCE_DEFAULTS;

  return {
    id: preferences?._id ?? null,
    userId,
    appearance: {
      language: preferences?.language ?? defaults.appearance.language,
      primaryColor:
        preferences?.primaryColor ?? defaults.appearance.primaryColor,
      foregroundOverride:
        preferences?.foregroundOverride ??
        defaults.appearance.foregroundOverride,
      fontSize: preferences?.fontSize ?? defaults.appearance.fontSize,
      theme: normalizeThemeMode(
        preferences?.theme ?? defaults.appearance.theme,
      ),
      starredColors:
        preferences?.starredColors ?? defaults.appearance.starredColors,
      sidebar: preferences?.sidebar ?? defaults.appearance.sidebar,
      sidebarLastOpen:
        preferences?.sidebarLastOpen ?? defaults.appearance.sidebarLastOpen,
      hideNumbers: preferences?.hideNumbers ?? defaults.appearance.hideNumbers,
      openCommandPaletteOnType:
        preferences?.openCommandPaletteOnType ??
        defaults.appearance.openCommandPaletteOnType,
      reduceMotion:
        preferences?.reduceMotion ?? defaults.appearance.reduceMotion,
      unsavedChangesBehaviour:
        preferences?.unsavedChangesBehaviour ??
        defaults.appearance.unsavedChangesBehaviour,
      calendarZoom:
        preferences?.calendarZoom ?? defaults.appearance.calendarZoom,
      useVisits: preferences?.useVisits ?? defaults.appearance.useVisits,
      alwaysShowNumpad:
        preferences?.alwaysShowNumpad ?? defaults.appearance.alwaysShowNumpad,
    },
    calendar: {
      view: preferences?.calendarView ?? defaults.calendar.view,
      rangeDays:
        preferences?.calendarRangeDays ?? defaults.calendar.rangeDays,
      timeZone: preferences?.calendarTimeZone ?? defaults.calendar.timeZone,
      timeZoneMode:
        preferences?.calendarTimeZoneMode ?? defaults.calendar.timeZoneMode,
    },
    tablePreferences: preferences?.tablePreferences
      ? tablePreferencesWithoutColumnVisibility(preferences.tablePreferences)
      : defaults.tablePreferences,
    createdAt: preferences?.createdAt ?? null,
    updatedAt: preferences?.updatedAt ?? null,
  };
}

export async function updateMyUserPreferences(
  ctx: UpdateMyUserPreferencesCtx,
  args: UpdateMyUserPreferencesArgs,
) {
  const argsForWrite =
    args.tablePreferences === undefined
      ? args
      : {
          ...args,
          tablePreferences: tablePreferencesWithoutColumnVisibility(
            args.tablePreferences,
          ),
        };

  const existingPreferences = await getStoredUserPreferences(ctx, ctx.userId);
  const hasUpdates = Object.values(argsForWrite).some(
    (value) => value !== undefined,
  );

  if (!existingPreferences) {
    if (!hasUpdates) {
      return toPreferenceResponse(ctx.userId, null);
    }

    const now = Date.now();
    const preferenceId = await ctx.db.insert("userPreferences", {
      ...defaultUserPreferenceDocument(ctx.userId),
      ...argsForWrite,
      createdAt: now,
      updatedAt: now,
    });

    return toPreferenceResponse(ctx.userId, await ctx.db.get(preferenceId));
  }

  if (!hasUpdates) {
    return toPreferenceResponse(ctx.userId, existingPreferences);
  }

  await ctx.db.patch(existingPreferences._id, {
    ...argsForWrite,
    updatedAt: Date.now(),
  });

  return toPreferenceResponse(
    ctx.userId,
    await ctx.db.get(existingPreferences._id),
  );
}
