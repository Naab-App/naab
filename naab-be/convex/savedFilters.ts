import { v } from "convex/values";
import { clinicMutation, clinicQuery } from "./functions";
import {
  createSavedFilter,
  getSavedFilter,
  listSavedFilters,
  removeSavedFilter,
  updateSavedFilter,
} from "./model/savedFilters";

export const list = clinicQuery({
  args: { feature: v.string() },
  handler: async (ctx, args) => listSavedFilters(ctx, args.feature),
});

export const get = clinicQuery({
  args: { filterId: v.id("savedFilters") },
  handler: async (ctx, args) => getSavedFilter(ctx, args.filterId),
});

export const create = clinicMutation({
  args: {
    name: v.string(),
    feature: v.string(),
    filterData: v.any(),
  },
  handler: async (ctx, args) => createSavedFilter(ctx, args),
});

export const update = clinicMutation({
  args: {
    filterId: v.id("savedFilters"),
    name: v.optional(v.string()),
    filterData: v.optional(v.any()),
  },
  handler: async (ctx, args) => updateSavedFilter(ctx, args),
});

export const remove = clinicMutation({
  args: { filterId: v.id("savedFilters") },
  handler: async (ctx, args) => removeSavedFilter(ctx, args.filterId),
});
