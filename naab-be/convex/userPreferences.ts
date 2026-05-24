import { v } from "convex/values";
import { authedMutation, authedQuery } from "./functions";
import {
  calendarRangeDaysValidator,
  calendarTimeZoneModeValidator,
  calendarViewValidator,
  fontSizeValidator,
  foregroundOverrideValidator,
  getStoredUserPreferences,
  languagePreferenceValidator,
  sidebarPreferenceValidator,
  tablePreferencesValidator,
  themeModeValidator,
  toPreferenceResponse,
  unsavedChangesBehaviourValidator,
  updateMyUserPreferences,
} from "./model/userPreferences";

export const getMy = authedQuery({
  args: {},
  handler: async (ctx) =>
    toPreferenceResponse(
      ctx.userId,
      await getStoredUserPreferences(ctx, ctx.userId),
    ),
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
    calendarView: v.optional(calendarViewValidator),
    calendarRangeDays: v.optional(calendarRangeDaysValidator),
    calendarTimeZone: v.optional(v.string()),
    calendarTimeZoneMode: v.optional(calendarTimeZoneModeValidator),
    tablePreferences: v.optional(tablePreferencesValidator),
  },
  handler: (ctx, args) => updateMyUserPreferences(ctx, args),
});
