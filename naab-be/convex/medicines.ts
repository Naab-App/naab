import { v } from "convex/values";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import {
  createMedicine,
  getMedicine,
  listMedicineSuggestions,
  listMedicines,
  medicineSortByValidator,
  medicineTabValidator,
  optionalNullableString,
  removeMedicine,
  updateMedicine,
} from "./model/medicines";

export const list = clinicQuery({
  args: {
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    sortBy: v.optional(medicineSortByValidator),
    sortOrder: v.optional(sortOrderValidator),
    tab: v.optional(medicineTabValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_READ);
    return listMedicines(ctx, args);
  },
});

export const listSuggestions = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_READ);
    return listMedicineSuggestions(ctx);
  },
});

export const get = clinicQuery({
  args: {
    medicineId: v.id("prescriptionTemplates"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_READ);
    return getMedicine(ctx, args.medicineId);
  },
});

export const create = clinicMutation({
  args: {
    drugName: v.string(),
    dosage: optionalNullableString,
    route: optionalNullableString,
    frequency: optionalNullableString,
    duration: optionalNullableString,
    specialInstructions: optionalNullableString,
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_CREATE);
    return createMedicine(ctx, args);
  },
});

export const update = clinicMutation({
  args: {
    medicineId: v.id("prescriptionTemplates"),
    drugName: v.optional(v.string()),
    dosage: optionalNullableString,
    route: optionalNullableString,
    frequency: optionalNullableString,
    duration: optionalNullableString,
    specialInstructions: optionalNullableString,
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_UPDATE);
    return updateMedicine(ctx, args);
  },
});

export const remove = clinicMutation({
  args: {
    medicineId: v.id("prescriptionTemplates"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_DELETE);
    return removeMedicine(ctx, args.medicineId);
  },
});
