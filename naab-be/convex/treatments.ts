import { v } from "convex/values";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import {
  createTreatment,
  getTreatment,
  listTreatmentSummary,
  listTreatments,
  listTreatmentsPage,
  optionalNullableString,
  treatmentSortByValidator,
  updateTreatment,
} from "./model/treatments";

export const list = clinicQuery({
  args: {
    search: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    sortBy: v.optional(treatmentSortByValidator),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.TREATMENTS_READ);
    return listTreatments(ctx, args);
  },
});

export const listPage = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    sortBy: v.optional(treatmentSortByValidator),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.TREATMENTS_READ);
    return listTreatmentsPage(ctx, args);
  },
});

export const summary = clinicQuery({
  args: {
    search: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.TREATMENTS_READ);
    return listTreatmentSummary(ctx, args);
  },
});

export const get = clinicQuery({
  args: {
    treatmentId: v.id("treatments"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.TREATMENTS_READ);
    return getTreatment(ctx, args.treatmentId);
  },
});

export const create = clinicMutation({
  args: {
    name: v.string(),
    code: optionalNullableString,
    description: optionalNullableString,
    price: v.number(),
    color: optionalNullableString,
    sortOrder: v.optional(v.number()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.TREATMENTS_CREATE);
    return createTreatment(ctx, args);
  },
});

export const update = clinicMutation({
  args: {
    treatmentId: v.id("treatments"),
    name: v.optional(v.string()),
    code: optionalNullableString,
    description: optionalNullableString,
    price: v.optional(v.number()),
    color: optionalNullableString,
    sortOrder: v.optional(v.number()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.TREATMENTS_UPDATE);
    return updateTreatment(ctx, args);
  },
});
