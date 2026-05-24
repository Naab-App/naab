import { v } from "convex/values";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import {
  createDentist,
  getDentistDto,
  getDentistSchedule,
  listEligibleDentistMembers,
  promoteMemberToDentist,
  queryDentistListPage,
  queryDentistSummaryPage,
  updateDentist,
} from "./model/dentists";

const listSortByValidator = v.union(
  v.literal("name"),
  v.literal("commissionRate"),
  v.literal("createdAt"),
);

export const list = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    specialization: v.optional(v.string()),
    hasCommission: v.optional(v.string()),
    sortBy: v.optional(listSortByValidator),
    sortOrder: v.optional(sortOrderValidator),
    mustInclude: v.optional(v.id("dentists")),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_READ);
    return await queryDentistListPage(ctx, args);
  },
});

export const summary = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    mustInclude: v.optional(v.id("dentists")),
  },
  handler: async (ctx, args) => {
    return await queryDentistSummaryPage(ctx, args);
  },
});

export const get = clinicQuery({
  args: {
    dentistId: v.id("dentists"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_READ);
    return await getDentistDto(ctx, args.dentistId);
  },
});

export const create = clinicMutation({
  args: {
    memberId: v.id("clinicMembers"),
    licenseNumber: v.optional(v.union(v.string(), v.null())),
    specialization: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_CREATE);
    return await createDentist(ctx, args);
  },
});

export const update = clinicMutation({
  args: {
    dentistId: v.id("dentists"),
    licenseNumber: v.optional(v.union(v.string(), v.null())),
    specialization: v.optional(v.union(v.string(), v.null())),
    commissionRate: v.optional(v.number()),
    color: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_UPDATE);
    return await updateDentist(ctx, args);
  },
});

export const eligibleMembers = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_READ);
    return await listEligibleDentistMembers(ctx);
  },
});

export const promoteMember = clinicMutation({
  args: {
    memberId: v.id("clinicMembers"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_CREATE);
    return await promoteMemberToDentist(ctx, args.memberId);
  },
});

export const getSchedule = clinicQuery({
  args: {
    dentistId: v.id("dentists"),
    startDate: v.optional(v.union(v.string(), v.null())),
    endDate: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.DENTISTS_READ);
    return await getDentistSchedule(ctx, args);
  },
});
