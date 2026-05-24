import { v } from "convex/values";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { patientGenderValidator } from "./lib/clinical";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import { now } from "./lib/time";
import { patientActivityFilterValidator } from "./model/patientActivity";
import {
  createPatient,
  getPatientDto,
  queryPatientDentists,
  queryPatientListPage,
  queryPatientSummaryPage,
  refundPatientBalance,
  updatePatient,
} from "./model/patients";

const patientSortByValidator = v.union(
  v.literal("createdAt"),
  v.literal("fullName"),
  v.literal("familyName"),
  v.literal("gender"),
  v.literal("phone"),
  v.literal("totalInvoiced"),
  v.literal("totalPaid"),
  v.literal("totalUnpaid"),
  v.literal("availableBalance"),
  v.literal("lastVisitAt"),
);

export const list = clinicQuery({
  args: {
    currentTimestamp: v.optional(v.number()),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    activityFilter: v.optional(patientActivityFilterValidator),
    referenceTimestamp: v.optional(v.number()),
    gender: v.optional(patientGenderValidator),
    familyId: v.optional(v.id("families")),
    excludeFamilyId: v.optional(v.id("families")),
    primaryDentistId: v.optional(v.id("dentists")),
    sortBy: v.optional(patientSortByValidator),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);
    return await queryPatientListPage(ctx, args);
  },
});

export const getSummary = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);
    return await queryPatientSummaryPage(ctx, args);
  },
});

export const get = clinicQuery({
  args: {
    currentTimestamp: v.optional(v.number()),
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);
    return await getPatientDto(
      ctx,
      args.patientId,
      args.currentTimestamp ?? now(),
    );
  },
});

export const getDentists = clinicQuery({
  args: {
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);
    return await queryPatientDentists(ctx, args.patientId);
  },
});

export const create = clinicMutation({
  args: {
    fullName: v.string(),
    customId: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    dateOfBirth: v.optional(v.string()),
    gender: v.optional(patientGenderValidator),
    isChild: v.optional(v.boolean()),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    state: v.optional(v.string()),
    postalCode: v.optional(v.string()),
    country: v.optional(v.string()),
    photoUrl: v.optional(v.string()),
    notes: v.optional(v.string()),
    familyId: v.optional(v.id("families")),
    primaryDentistId: v.optional(v.id("dentists")),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_CREATE);
    return await createPatient(ctx, args);
  },
});

export const update = clinicMutation({
  args: {
    patientId: v.id("patients"),
    fullName: v.optional(v.string()),
    customId: v.optional(v.union(v.string(), v.null())),
    phone: v.optional(v.union(v.string(), v.null())),
    email: v.optional(v.union(v.string(), v.null())),
    dateOfBirth: v.optional(v.union(v.string(), v.null())),
    gender: v.optional(v.union(patientGenderValidator, v.null())),
    isChild: v.optional(v.boolean()),
    address: v.optional(v.union(v.string(), v.null())),
    city: v.optional(v.union(v.string(), v.null())),
    state: v.optional(v.union(v.string(), v.null())),
    postalCode: v.optional(v.union(v.string(), v.null())),
    country: v.optional(v.union(v.string(), v.null())),
    photoUrl: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.union(v.string(), v.null())),
    familyId: v.optional(v.union(v.id("families"), v.null())),
    primaryDentistId: v.optional(v.union(v.id("dentists"), v.null())),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    return await updatePatient(ctx, args);
  },
});

export const refundBalance = clinicMutation({
  args: {
    patientId: v.id("patients"),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    return await refundPatientBalance(ctx, args);
  },
});
