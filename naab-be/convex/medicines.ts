import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import {
  type BackendFilterRule,
  matchesDateRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
} from "./lib/listing";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import { now } from "./model/clinical/common";
import { requirePrescriptionTemplate } from "./model/clinical/records";
import {
  buildSearchText,
  normalizeSearchTerm,
  searchTextIncludes,
} from "./model/searchText";

type MedicineReadCtx = Pick<QueryCtx | MutationCtx, "db">;

export type MedicineSortBy =
  | "createdAt"
  | "dosage"
  | "duration"
  | "frequency"
  | "name"
  | "route"
  | "updatedAt";

export type MedicineTab = "recently";

import { RECENTLY_ADDED_WINDOW_MS } from "@naab/shared/clinical";

const medicineSortByValidator = v.union(
  v.literal("createdAt"),
  v.literal("dosage"),
  v.literal("duration"),
  v.literal("frequency"),
  v.literal("name"),
  v.literal("route"),
  v.literal("updatedAt"),
);

const medicineTabValidator = v.union(v.literal("recently"));

const optionalNullableString = v.optional(v.union(v.string(), v.null()));

function normalizeOptional(
  value: string | null | undefined,
): string | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function buildMedicineSearchText(medicine: {
  templateName: string;
  drugName: string;
  dosage?: string;
  route?: string;
  frequency?: string;
  duration?: string;
  specialInstructions?: string;
}) {
  return buildSearchText(
    medicine.templateName,
    medicine.drugName,
    medicine.dosage,
    medicine.route,
    medicine.frequency,
    medicine.duration,
    medicine.specialInstructions,
  );
}

async function loadTemplateMedications(
  ctx: MedicineReadCtx,
  templateId: Id<"prescriptionTemplates">,
): Promise<Doc<"prescriptionTemplateMedications">[]> {
  const medications = await ctx.db
    .query("prescriptionTemplateMedications")
    .withIndex("by_template", (q) => q.eq("templateId", templateId))
    .collect();

  return medications.sort((left, right) => left.sortOrder - right.sortOrder);
}

function toMedicineDto(
  template: Doc<"prescriptionTemplates">,
  medications: Doc<"prescriptionTemplateMedications">[],
) {
  const primaryMedication = medications[0];

  return {
    id: template._id,
    clinicId: template.clinicId,
    name: primaryMedication?.drugName ?? template.name,
    dosage: primaryMedication?.dosage ?? null,
    route: primaryMedication?.route ?? null,
    frequency: primaryMedication?.frequency ?? null,
    duration: primaryMedication?.duration ?? null,
    specialInstructions: primaryMedication?.specialInstructions ?? null,
    medicationCount: medications.length,
    createdAt: new Date(template.createdAt).toISOString(),
    updatedAt: new Date(template.updatedAt).toISOString(),
  };
}

function matchesSearch(
  template: Doc<"prescriptionTemplates">,
  medications: Doc<"prescriptionTemplateMedications">[],
  search: string | undefined,
): boolean {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  if (searchTextIncludes(template.name, needle)) {
    return true;
  }

  return medications.some((medication) => {
    const fields = [
      medication.drugName,
      medication.dosage,
      medication.route,
      medication.frequency,
      medication.duration,
      medication.specialInstructions,
    ];

    return fields.some((field) => searchTextIncludes(field, needle));
  });
}

function matchesTab(
  medicine: ReturnType<typeof toMedicineDto>,
  tab: MedicineTab | undefined,
  currentTime: number,
): boolean {
  if (tab === undefined) {
    return true;
  }

  return (
    new Date(medicine.createdAt).getTime() >=
    currentTime - RECENTLY_ADDED_WINDOW_MS
  );
}

function matchesMedicineFilterRule(
  medicine: ReturnType<typeof toMedicineDto>,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "name":
      return matchesStringRule(medicine.name, rule.operator, rule.value);
    case "dosage":
      return matchesStringRule(medicine.dosage, rule.operator, rule.value);
    case "route":
      return matchesStringRule(medicine.route, rule.operator, rule.value);
    case "frequency":
      return matchesStringRule(medicine.frequency, rule.operator, rule.value);
    case "duration":
      return matchesStringRule(medicine.duration, rule.operator, rule.value);
    case "specialInstructions":
      return matchesStringRule(
        medicine.specialInstructions,
        rule.operator,
        rule.value,
      );
    case "medicationCount":
      return matchesNumberRule(
        medicine.medicationCount,
        rule.operator,
        rule.value,
      );
    case "createdAt":
      return matchesDateRule(medicine.createdAt, rule.operator, rule.value);
    case "updatedAt":
      return matchesDateRule(medicine.updatedAt, rule.operator, rule.value);
    default:
      return true;
  }
}

function compareStrings(
  left: string | null | undefined,
  right: string | null | undefined,
  order: "asc" | "desc",
): number {
  const result = (left ?? "").localeCompare(right ?? "", undefined, {
    sensitivity: "base",
  });

  return order === "asc" ? result : -result;
}

function compareNumbers(
  left: number,
  right: number,
  order: "asc" | "desc",
): number {
  const result = left - right;
  return order === "asc" ? result : -result;
}

function applySorting(
  rows: ReturnType<typeof toMedicineDto>[],
  sortBy: MedicineSortBy | undefined,
  sortOrder: "asc" | "desc",
): ReturnType<typeof toMedicineDto>[] {
  const field = sortBy ?? "createdAt";
  const copy = [...rows];

  copy.sort((left, right) => {
    switch (field) {
      case "name":
        return compareStrings(left.name, right.name, sortOrder);
      case "dosage":
        return compareStrings(left.dosage, right.dosage, sortOrder);
      case "route":
        return compareStrings(left.route, right.route, sortOrder);
      case "frequency":
        return compareStrings(left.frequency, right.frequency, sortOrder);
      case "duration":
        return compareStrings(left.duration, right.duration, sortOrder);
      case "createdAt":
        return compareNumbers(
          new Date(left.createdAt).getTime(),
          new Date(right.createdAt).getTime(),
          sortOrder,
        );
      case "updatedAt":
      default:
        return compareNumbers(
          new Date(left.updatedAt).getTime(),
          new Date(right.updatedAt).getTime(),
          sortOrder,
        );
    }
  });

  return copy;
}

function toMedicationSuggestion(
  medication: Doc<"prescriptionTemplateMedications">,
) {
  return {
    drugName: medication.drugName,
    dosage: medication.dosage ?? null,
    route: medication.route ?? null,
    frequency: medication.frequency ?? null,
    duration: medication.duration ?? null,
    specialInstructions: medication.specialInstructions ?? null,
  };
}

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

    const searchTerm = normalizeSearchTerm(args.search);
    const templates = searchTerm
      ? await ctx.db
          .query("prescriptionTemplates")
          .withSearchIndex("search_text", (q) =>
            q
              .search("searchText", searchTerm)
              .eq("clinicId", ctx.clinicId)
              .eq("deletedAt", undefined),
          )
          .collect()
      : await ctx.db
          .query("prescriptionTemplates")
          .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
          .collect();
    const activeTemplates = templates.filter(
      (template) => template.deletedAt === undefined,
    );

    const medicineRows = await Promise.all(
      activeTemplates.map(async (template) => {
        const medications = await loadTemplateMedications(ctx, template._id);

        return {
          template,
          medications,
          medicine: toMedicineDto(template, medications),
        };
      }),
    );

    const filterNode = parseFilterNode(args.filter);
    const currentTime = now();
    const filtered = medicineRows.filter((row) => {
      return (
        (searchTerm !== null ||
          matchesSearch(row.template, row.medications, args.search)) &&
        matchesTab(row.medicine, args.tab, currentTime) &&
        matchesFilterNode(row.medicine, filterNode, matchesMedicineFilterRule)
      );
    });

    return {
      data: applySorting(
        filtered.map((row) => row.medicine),
        args.sortBy,
        args.sortOrder ?? (args.sortBy === undefined ? "desc" : "asc"),
      ),
    };
  },
});

export const listSuggestions = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_READ);

    const medications = await ctx.db
      .query("prescriptionTemplateMedications")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect();

    const uniqueByDrugName = new Map<
      string,
      ReturnType<typeof toMedicationSuggestion>
    >();

    for (const medication of medications) {
      const key = medication.drugName.trim().toLowerCase();
      if (!key || uniqueByDrugName.has(key)) {
        continue;
      }

      uniqueByDrugName.set(key, toMedicationSuggestion(medication));
    }

    return {
      data: [...uniqueByDrugName.values()].sort((left, right) =>
        left.drugName.localeCompare(right.drugName),
      ),
    };
  },
});

export const get = clinicQuery({
  args: {
    medicineId: v.id("prescriptionTemplates"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_READ);
    const template = await requirePrescriptionTemplate(
      ctx,
      ctx.clinicId,
      args.medicineId,
    );
    const medications = await loadTemplateMedications(ctx, template._id);

    return toMedicineDto(template, medications);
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

    const drugName = args.drugName.trim();
    if (drugName.length === 0) {
      throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NAME_REQUIRED);
    }

    const timestamp = now();
    const dosage = normalizeOptional(args.dosage);
    const route = normalizeOptional(args.route);
    const frequency = normalizeOptional(args.frequency);
    const duration = normalizeOptional(args.duration);
    const specialInstructions = normalizeOptional(args.specialInstructions);
    const templateId = await ctx.db.insert("prescriptionTemplates", {
      clinicId: ctx.clinicId,
      name: drugName,
      searchText: buildMedicineSearchText({
        templateName: drugName,
        drugName,
        dosage,
        route,
        frequency,
        duration,
        specialInstructions,
      }),
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    await ctx.db.insert("prescriptionTemplateMedications", {
      clinicId: ctx.clinicId,
      templateId,
      drugName,
      dosage,
      route,
      frequency,
      duration,
      specialInstructions,
      sortOrder: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    const template = await ctx.db.get(templateId);
    if (!template) {
      throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NOT_FOUND);
    }

    const medications = await loadTemplateMedications(ctx, templateId);
    return toMedicineDto(template, medications);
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

    const template = await requirePrescriptionTemplate(
      ctx,
      ctx.clinicId,
      args.medicineId,
    );
    const existingMedications = await loadTemplateMedications(
      ctx,
      template._id,
    );
    const existingPrimaryMedication = existingMedications[0];
    const nextDrugName =
      args.drugName?.trim() ??
      existingPrimaryMedication?.drugName ??
      template.name;

    if (nextDrugName.length === 0) {
      throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NAME_REQUIRED);
    }

    const timestamp = now();
    const dosage = normalizeOptional(args.dosage);
    const route = normalizeOptional(args.route);
    const frequency = normalizeOptional(args.frequency);
    const duration = normalizeOptional(args.duration);
    const specialInstructions = normalizeOptional(args.specialInstructions);
    await ctx.db.patch(template._id, {
      name: nextDrugName,
      searchText: buildMedicineSearchText({
        templateName: nextDrugName,
        drugName: nextDrugName,
        dosage,
        route,
        frequency,
        duration,
        specialInstructions,
      }),
      updatedAt: timestamp,
    });

    for (const medication of existingMedications) {
      await ctx.db.delete(medication._id);
    }

    await ctx.db.insert("prescriptionTemplateMedications", {
      clinicId: ctx.clinicId,
      templateId: template._id,
      drugName: nextDrugName,
      dosage,
      route,
      frequency,
      duration,
      specialInstructions,
      sortOrder: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    const refreshedTemplate = await ctx.db.get(template._id);
    if (!refreshedTemplate) {
      throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NOT_FOUND);
    }

    const medications = await loadTemplateMedications(ctx, template._id);
    return toMedicineDto(refreshedTemplate, medications);
  },
});

export const remove = clinicMutation({
  args: {
    medicineId: v.id("prescriptionTemplates"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_DELETE);
    const template = await requirePrescriptionTemplate(
      ctx,
      ctx.clinicId,
      args.medicineId,
    );
    const timestamp = now();

    await ctx.db.patch(template._id, {
      deletedAt: timestamp,
      updatedAt: timestamp,
    });

    return {
      medicineId: template._id,
    };
  },
});
