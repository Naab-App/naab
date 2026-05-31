import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import {
  authedMutation,
  authedQuery,
  type AuthedMutationCtx,
  type AuthedQueryCtx,
} from "./functions";
import {
  calendarRangeDaysValidator,
  calendarTimeZoneModeValidator,
  calendarViewValidator,
  fontSizeValidator,
  foregroundOverrideValidator,
  languagePreferenceValidator,
  sidebarPreferenceValidator,
  tablePreferencesValidator,
  themeModeValidator,
  normalizeThemeMode,
  unsavedChangesBehaviourValidator,
  USER_PREFERENCE_DEFAULTS,
  tablePreferencesWithoutColumnVisibility,
} from "./model/userPreferences";

type UserPreferenceDoc = Doc<"userPreferences">;
type UserPreferenceCtx =
  | Pick<AuthedQueryCtx, "db">
  | Pick<AuthedMutationCtx, "db">;

function toPreferenceResponse(
  userId: Id<"users">,
  preferences: UserPreferenceDoc | null,
) {
  return {
    id: preferences?._id ?? null,
    userId,
    appearance: {
      language:
        preferences?.language ?? USER_PREFERENCE_DEFAULTS.appearance.language,
      primaryColor:
        preferences?.primaryColor ??
        USER_PREFERENCE_DEFAULTS.appearance.primaryColor,
      foregroundOverride:
        preferences?.foregroundOverride ??
        USER_PREFERENCE_DEFAULTS.appearance.foregroundOverride,
      fontSize:
        preferences?.fontSize ?? USER_PREFERENCE_DEFAULTS.appearance.fontSize,
      theme: normalizeThemeMode(
        preferences?.theme ?? USER_PREFERENCE_DEFAULTS.appearance.theme,
      ),
      starredColors:
        preferences?.starredColors ??
        USER_PREFERENCE_DEFAULTS.appearance.starredColors,
      sidebar:
        preferences?.sidebar ?? USER_PREFERENCE_DEFAULTS.appearance.sidebar,
      sidebarLastOpen:
        preferences?.sidebarLastOpen ??
        USER_PREFERENCE_DEFAULTS.appearance.sidebarLastOpen,
      hideNumbers:
        preferences?.hideNumbers ??
        USER_PREFERENCE_DEFAULTS.appearance.hideNumbers,
      openCommandPaletteOnType:
        preferences?.openCommandPaletteOnType ??
        USER_PREFERENCE_DEFAULTS.appearance.openCommandPaletteOnType,
      reduceMotion:
        preferences?.reduceMotion ??
        USER_PREFERENCE_DEFAULTS.appearance.reduceMotion,
      unsavedChangesBehaviour:
        preferences?.unsavedChangesBehaviour ??
        USER_PREFERENCE_DEFAULTS.appearance.unsavedChangesBehaviour,
      calendarZoom:
        preferences?.calendarZoom ??
        USER_PREFERENCE_DEFAULTS.appearance.calendarZoom,
      useVisits:
        preferences?.useVisits ?? USER_PREFERENCE_DEFAULTS.appearance.useVisits,
      alwaysShowNumpad:
        preferences?.alwaysShowNumpad ??
        USER_PREFERENCE_DEFAULTS.appearance.alwaysShowNumpad,
      aiAssistantPanelExpanded:
        preferences?.aiAssistantPanelExpanded ??
        USER_PREFERENCE_DEFAULTS.appearance.aiAssistantPanelExpanded,
    },
    calendar: {
      view: preferences?.calendarView ?? USER_PREFERENCE_DEFAULTS.calendar.view,
      rangeDays:
        preferences?.calendarRangeDays ??
        USER_PREFERENCE_DEFAULTS.calendar.rangeDays,
      timeZone:
        preferences?.calendarTimeZone ??
        USER_PREFERENCE_DEFAULTS.calendar.timeZone,
      timeZoneMode:
        preferences?.calendarTimeZoneMode ??
        USER_PREFERENCE_DEFAULTS.calendar.timeZoneMode,
    },
    tablePreferences: preferences?.tablePreferences
      ? tablePreferencesWithoutColumnVisibility(preferences.tablePreferences)
      : USER_PREFERENCE_DEFAULTS.tablePreferences,
    createdAt: preferences?.createdAt ?? null,
    updatedAt: preferences?.updatedAt ?? null,
  };
}

async function getStoredUserPreferences(
  ctx: UserPreferenceCtx,
  userId: Id<"users">,
): Promise<UserPreferenceDoc | null> {
  const preferences = await ctx.db
    .query("userPreferences")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  return (
    [...preferences].sort((left, right) => {
      const leftUpdatedAt = left.updatedAt ?? left._creationTime;
      const rightUpdatedAt = right.updatedAt ?? right._creationTime;

      if (leftUpdatedAt !== rightUpdatedAt) {
        return rightUpdatedAt - leftUpdatedAt;
      }

      return right._creationTime - left._creationTime;
    })[0] ?? null
  );
}

export const getMy = authedQuery({
  args: {},
  handler: async (ctx) => {
    const preferences = await getStoredUserPreferences(ctx, ctx.userId);

    return toPreferenceResponse(ctx.userId, preferences);
  },
});

export const updateMy = authedMutation({
  args: {
    language: v.optional(languagePreferenceValidator),
    primaryColor: v.optional(v.string()),
    foregroundOverride: v.optional(foregroundOverrideValidator),
    fontSize: v.optional(fontSizeValidator),
    theme: v.optional(themeModeValidator),
    starredColors: v.optional(v.array(v.string())),
    sidebar: v.optional(sidebarPreferenceValidator),
    sidebarLastOpen: v.optional(v.boolean()),
    hideNumbers: v.optional(v.boolean()),
    openCommandPaletteOnType: v.optional(v.boolean()),
    reduceMotion: v.optional(v.boolean()),
    unsavedChangesBehaviour: v.optional(unsavedChangesBehaviourValidator),
    calendarZoom: v.optional(v.number()),
    useVisits: v.optional(v.boolean()),
    alwaysShowNumpad: v.optional(v.boolean()),
    aiAssistantPanelExpanded: v.optional(v.boolean()),
    calendarView: v.optional(calendarViewValidator),
    calendarRangeDays: v.optional(calendarRangeDaysValidator),
    calendarTimeZone: v.optional(v.string()),
    calendarTimeZoneMode: v.optional(calendarTimeZoneModeValidator),
    tablePreferences: v.optional(tablePreferencesValidator),
  },
  handler: async (ctx, args) => {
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
        userId: ctx.userId,
        language: USER_PREFERENCE_DEFAULTS.appearance.language,
        primaryColor: USER_PREFERENCE_DEFAULTS.appearance.primaryColor,
        foregroundOverride:
          USER_PREFERENCE_DEFAULTS.appearance.foregroundOverride,
        fontSize: USER_PREFERENCE_DEFAULTS.appearance.fontSize,
        theme: USER_PREFERENCE_DEFAULTS.appearance.theme,
        starredColors: [...USER_PREFERENCE_DEFAULTS.appearance.starredColors],
        sidebar: USER_PREFERENCE_DEFAULTS.appearance.sidebar,
        sidebarLastOpen: USER_PREFERENCE_DEFAULTS.appearance.sidebarLastOpen,
        hideNumbers: USER_PREFERENCE_DEFAULTS.appearance.hideNumbers,
        openCommandPaletteOnType:
          USER_PREFERENCE_DEFAULTS.appearance.openCommandPaletteOnType,
        reduceMotion: USER_PREFERENCE_DEFAULTS.appearance.reduceMotion,
        unsavedChangesBehaviour:
          USER_PREFERENCE_DEFAULTS.appearance.unsavedChangesBehaviour,
        calendarZoom: USER_PREFERENCE_DEFAULTS.appearance.calendarZoom,
        useVisits: USER_PREFERENCE_DEFAULTS.appearance.useVisits,
        alwaysShowNumpad: USER_PREFERENCE_DEFAULTS.appearance.alwaysShowNumpad,
        aiAssistantPanelExpanded:
          USER_PREFERENCE_DEFAULTS.appearance.aiAssistantPanelExpanded,
        calendarView: USER_PREFERENCE_DEFAULTS.calendar.view,
        calendarRangeDays: USER_PREFERENCE_DEFAULTS.calendar.rangeDays,
        calendarTimeZone: USER_PREFERENCE_DEFAULTS.calendar.timeZone,
        calendarTimeZoneMode: USER_PREFERENCE_DEFAULTS.calendar.timeZoneMode,
        tablePreferences: { ...USER_PREFERENCE_DEFAULTS.tablePreferences },
        ...argsForWrite,
        createdAt: now,
        updatedAt: now,
      });
      const createdPreferences = await ctx.db.get(preferenceId);

      return toPreferenceResponse(ctx.userId, createdPreferences);
    }

    if (!hasUpdates) {
      return toPreferenceResponse(ctx.userId, existingPreferences);
    }

    await ctx.db.patch(existingPreferences._id, {
      ...argsForWrite,
      updatedAt: Date.now(),
    });
    const updatedPreferences = await ctx.db.get(existingPreferences._id);

    return toPreferenceResponse(ctx.userId, updatedPreferences);
  },
});
