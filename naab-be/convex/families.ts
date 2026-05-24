import { v } from "convex/values";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import {
  createFamily,
  getFamilyDetail,
  listFamilies,
  manageFamilyMembers,
  removeFamilyMember,
  updateFamily,
} from "./model/families";

const familySortByValidator = v.union(
  v.literal("name"),
  v.literal("headPatientName"),
  v.literal("memberCount"),
);

export const list = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    sortBy: v.optional(familySortByValidator),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_READ);
    return await listFamilies(ctx, args);
  },
});

export const get = clinicQuery({
  args: {
    familyId: v.id("families"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_READ);
    return await getFamilyDetail(ctx, args.familyId);
  },
});

export const create = clinicMutation({
  args: {
    name: v.optional(v.string()),
    headPatientId: v.optional(v.id("patients")),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_CREATE);
    return await createFamily(ctx, args);
  },
});

export const update = clinicMutation({
  args: {
    familyId: v.id("families"),
    name: v.optional(v.string()),
    headPatientId: v.optional(v.union(v.id("patients"), v.null())),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_UPDATE);
    return await updateFamily(ctx, args);
  },
});

export const manageMembers = clinicMutation({
  args: {
    familyId: v.id("families"),
    memberPatientIds: v.array(v.id("patients")),
    headPatientId: v.optional(v.union(v.id("patients"), v.null())),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_MANAGE_MEMBERS);
    return await manageFamilyMembers(ctx, args);
  },
});

export const removeMember = clinicMutation({
  args: {
    familyId: v.id("families"),
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.FAMILIES_MANAGE_MEMBERS);
    return await removeFamilyMember(ctx, args);
  },
});
