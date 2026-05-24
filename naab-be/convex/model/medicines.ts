import { v } from "convex/values";
import { RECENTLY_ADDED_WINDOW_MS } from "@naab/shared/clinical";
import type { Doc, Id } from "../_generated/dataModel";
import type { ClinicMutationCtx, ClinicQueryCtx } from "../functions";
import { AppError, ERROR_CODES } from "../lib/errors";
import {
  compareStrings,
  matchesDateRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
  type BackendFilterRule,
  type SortOrder,
} from "../lib/listing";
import { now } from "../lib/time";
import { requirePrescriptionTemplate } from "./clinical/records";
import { toIsoTimestamp } from "./readModels";
import { buildSearchText, normalizeSearchTerm } from "./searchText";

type MedicineCtx = ClinicQueryCtx | ClinicMutationCtx;

export type MedicineSortBy =
  | "createdAt"
  | "dosage"
  | "duration"
  | "frequency"
  | "name"
  | "route"
  | "updatedAt";

export type MedicineTab = "recently";

export type MedicineDto = ReturnType<typeof toMedicineDto>;

export const medicineSortByValidator = v.union(
  v.literal("createdAt"),
  v.literal("dosage"),
  v.literal("duration"),
  v.literal("frequency"),
  v.literal("name"),
  v.literal("route"),
  v.literal("updatedAt"),
);

export const medicineTabValidator = v.union(v.literal("recently"));

export const optionalNullableString = v.optional(v.union(v.string(), v.null()));

interface MedicineFieldInput {
  dosage?: string | null;
  route?: string | null;
  frequency?: string | null;
  duration?: string | null;
  specialInstructions?: string | null;
}

interface ListMedicinesArgs {
  search?: string;
  filter?: string;
  sortBy?: MedicineSortBy;
  sortOrder?: SortOrder;
  tab?: MedicineTab;
}

interface CreateMedicineArgs extends MedicineFieldInput {
  drugName: string;
}

interface UpdateMedicineArgs extends MedicineFieldInput {
  medicineId: Id<"prescriptionTemplates">;
  drugName?: string;
}

function normalizeOptional(
  value: string | null | undefined,
): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function normalizeMedicineFields(args: MedicineFieldInput) {
  return {
    dosage: normalizeOptional(args.dosage),
    route: normalizeOptional(args.route),
    frequency: normalizeOptional(args.frequency),
    duration: normalizeOptional(args.duration),
    specialInstructions: normalizeOptional(args.specialInstructions),
  };
}

function buildMedicineSearchText(
  drugName: string,
  fields: ReturnType<typeof normalizeMedicineFields>,
) {
  return buildSearchText(
    drugName,
    drugName,
    fields.dosage,
    fields.route,
    fields.frequency,
    fields.duration,
    fields.specialInstructions,
  );
}

async function loadTemplateMedications(
  ctx: MedicineCtx,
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
    createdAt: toIsoTimestamp(template.createdAt) ?? "",
    updatedAt: toIsoTimestamp(template.updatedAt) ?? "",
  };
}

function matchesTab(
  medicine: MedicineDto,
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
  medicine: MedicineDto,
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

function compareMedicines(
  left: MedicineDto,
  right: MedicineDto,
  sortBy: MedicineSortBy | undefined,
  sortOrder: SortOrder,
): number {
  switch (sortBy ?? "createdAt") {
    case "name":
      return compareStrings(left.name, right.name, sortOrder);
    case "dosage":
      return compareStrings(left.dosage ?? "", right.dosage ?? "", sortOrder);
    case "route":
      return compareStrings(left.route ?? "", right.route ?? "", sortOrder);
    case "frequency":
      return compareStrings(
        left.frequency ?? "",
        right.frequency ?? "",
        sortOrder,
      );
    case "duration":
      return compareStrings(left.duration ?? "", right.duration ?? "", sortOrder);
    case "updatedAt":
      return compareStrings(left.updatedAt, right.updatedAt, sortOrder);
    case "createdAt":
      return compareStrings(left.createdAt, right.createdAt, sortOrder);
  }
}

async function loadActiveTemplates(
  ctx: ClinicQueryCtx,
  search?: string,
): Promise<Doc<"prescriptionTemplates">[]> {
  const searchTerm = normalizeSearchTerm(search);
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

  return templates.filter((template) => template.deletedAt === undefined);
}

export async function listMedicines(
  ctx: ClinicQueryCtx,
  args: ListMedicinesArgs,
) {
  const templates = await loadActiveTemplates(ctx, args.search);
  const filterNode = parseFilterNode(args.filter);
  const currentTime = now();
  const sortOrder = args.sortOrder ?? (args.sortBy === undefined ? "desc" : "asc");

  const medicines: MedicineDto[] = [];

  for (const template of templates) {
    const medications = await loadTemplateMedications(ctx, template._id);
    const medicine = toMedicineDto(template, medications);

    if (
      !matchesTab(medicine, args.tab, currentTime) ||
      !matchesFilterNode(medicine, filterNode, matchesMedicineFilterRule)
    ) {
      continue;
    }

    medicines.push(medicine);
  }

  medicines.sort((left, right) =>
    compareMedicines(left, right, args.sortBy, sortOrder),
  );

  return { data: medicines };
}

export async function listMedicineSuggestions(ctx: ClinicQueryCtx) {
  const medications = await ctx.db
    .query("prescriptionTemplateMedications")
    .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
    .collect();

  const uniqueByDrugName = new Map<
    string,
    {
      drugName: string;
      dosage: string | null;
      route: string | null;
      frequency: string | null;
      duration: string | null;
      specialInstructions: string | null;
    }
  >();

  for (const medication of medications) {
    const key = medication.drugName.trim().toLowerCase();
    if (!key || uniqueByDrugName.has(key)) {
      continue;
    }

    uniqueByDrugName.set(key, {
      drugName: medication.drugName,
      dosage: medication.dosage ?? null,
      route: medication.route ?? null,
      frequency: medication.frequency ?? null,
      duration: medication.duration ?? null,
      specialInstructions: medication.specialInstructions ?? null,
    });
  }

  return {
    data: [...uniqueByDrugName.values()].sort((left, right) =>
      left.drugName.localeCompare(right.drugName),
    ),
  };
}

export async function getMedicine(
  ctx: ClinicQueryCtx,
  medicineId: Id<"prescriptionTemplates">,
) {
  const template = await requirePrescriptionTemplate(
    ctx,
    ctx.clinicId,
    medicineId,
  );
  const medications = await loadTemplateMedications(ctx, template._id);

  return toMedicineDto(template, medications);
}

async function replaceTemplateMedications(
  ctx: ClinicMutationCtx,
  templateId: Id<"prescriptionTemplates">,
  drugName: string,
  fields: ReturnType<typeof normalizeMedicineFields>,
  timestamp: number,
) {
  const existingMedications = await loadTemplateMedications(ctx, templateId);

  for (const medication of existingMedications) {
    await ctx.db.delete(medication._id);
  }

  await ctx.db.insert("prescriptionTemplateMedications", {
    clinicId: ctx.clinicId,
    templateId,
    drugName,
    ...fields,
    sortOrder: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

export async function createMedicine(
  ctx: ClinicMutationCtx,
  args: CreateMedicineArgs,
) {
  const drugName = args.drugName.trim();
  if (drugName.length === 0) {
    throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NAME_REQUIRED);
  }

  const timestamp = now();
  const fields = normalizeMedicineFields(args);
  const templateId = await ctx.db.insert("prescriptionTemplates", {
    clinicId: ctx.clinicId,
    name: drugName,
    searchText: buildMedicineSearchText(drugName, fields),
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  await ctx.db.insert("prescriptionTemplateMedications", {
    clinicId: ctx.clinicId,
    templateId,
    drugName,
    ...fields,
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
}

export async function updateMedicine(
  ctx: ClinicMutationCtx,
  args: UpdateMedicineArgs,
) {
  const template = await requirePrescriptionTemplate(
    ctx,
    ctx.clinicId,
    args.medicineId,
  );
  const existingMedications = await loadTemplateMedications(ctx, template._id);
  const existingPrimaryMedication = existingMedications[0];
  const nextDrugName =
    args.drugName?.trim() ??
    existingPrimaryMedication?.drugName ??
    template.name;

  if (nextDrugName.length === 0) {
    throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NAME_REQUIRED);
  }

  const timestamp = now();
  const fields = normalizeMedicineFields(args);

  await ctx.db.patch(template._id, {
    name: nextDrugName,
    searchText: buildMedicineSearchText(nextDrugName, fields),
    updatedAt: timestamp,
  });

  await replaceTemplateMedications(
    ctx,
    template._id,
    nextDrugName,
    fields,
    timestamp,
  );

  const refreshedTemplate = await ctx.db.get(template._id);
  if (!refreshedTemplate) {
    throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NOT_FOUND);
  }

  const medications = await loadTemplateMedications(ctx, template._id);
  return toMedicineDto(refreshedTemplate, medications);
}

export async function removeMedicine(
  ctx: ClinicMutationCtx,
  medicineId: Id<"prescriptionTemplates">,
) {
  const template = await requirePrescriptionTemplate(
    ctx,
    ctx.clinicId,
    medicineId,
  );
  const timestamp = now();

  await ctx.db.patch(template._id, {
    deletedAt: timestamp,
    updatedAt: timestamp,
  });

  return {
    medicineId: template._id,
  };
}
