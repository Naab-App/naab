import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import { now } from "./model/clinical/common";
import { requirePrescriptionTemplate } from "./model/clinical/records";
import {
  buildSearchText,
  normalizeSearchTerm,
  searchTextIncludes,
} from "./model/searchText";

type TemplateReadCtx = Pick<QueryCtx | MutationCtx, "db">;

const templateMedicationInput = v.object({
  drugName: v.string(),
  dosage: v.optional(v.union(v.string(), v.null())),
  route: v.optional(v.union(v.string(), v.null())),
  frequency: v.optional(v.union(v.string(), v.null())),
  duration: v.optional(v.union(v.string(), v.null())),
  specialInstructions: v.optional(v.union(v.string(), v.null())),
  sortOrder: v.optional(v.number()),
});

const MAX_MEDICATIONS = 50;

function normalizeOptional(
  value: string | null | undefined,
): string | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function buildTemplateSearchText(
  template: Pick<Doc<"prescriptionTemplates">, "name">,
  medications: Array<
    Pick<
      Doc<"prescriptionTemplateMedications">,
      | "drugName"
      | "dosage"
      | "route"
      | "frequency"
      | "duration"
      | "specialInstructions"
    >
  >,
): string {
  return buildSearchText(
    template.name,
    medications.flatMap((medication) => [
      medication.drugName,
      medication.dosage,
      medication.route,
      medication.frequency,
      medication.duration,
      medication.specialInstructions,
    ]),
  );
}

function toMedicationDto(med: Doc<"prescriptionTemplateMedications">): {
  id: Id<"prescriptionTemplateMedications">;
  templateId: Id<"prescriptionTemplates">;
  drugName: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
} {
  return {
    id: med._id,
    templateId: med.templateId,
    drugName: med.drugName,
    dosage: med.dosage ?? null,
    route: med.route ?? null,
    frequency: med.frequency ?? null,
    duration: med.duration ?? null,
    specialInstructions: med.specialInstructions ?? null,
    sortOrder: med.sortOrder,
    createdAt: med.createdAt,
    updatedAt: med.updatedAt,
  };
}

async function loadMedicationsForTemplates(
  ctx: TemplateReadCtx,
  templateIds: Id<"prescriptionTemplates">[],
) {
  if (templateIds.length === 0) {
    return new Map<
      Id<"prescriptionTemplates">,
      Doc<"prescriptionTemplateMedications">[]
    >();
  }

  const grouped = new Map<
    Id<"prescriptionTemplates">,
    Doc<"prescriptionTemplateMedications">[]
  >();

  for (const templateId of templateIds) {
    const meds = await ctx.db
      .query("prescriptionTemplateMedications")
      .withIndex("by_template", (q) => q.eq("templateId", templateId))
      .collect();
    grouped.set(
      templateId,
      meds.sort((a, b) => a.sortOrder - b.sortOrder),
    );
  }

  return grouped;
}

function buildTemplateDto(
  template: Doc<"prescriptionTemplates">,
  medications: Doc<"prescriptionTemplateMedications">[],
) {
  const sorted = [...medications].sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    id: template._id,
    clinicId: template.clinicId,
    name: template.name,
    medications: sorted.map(toMedicationDto),
    medicationCount: sorted.length,
    createdAt: template.createdAt,
    updatedAt: template.updatedAt,
  };
}

export type PrescriptionTemplateDto = ReturnType<typeof buildTemplateDto>;

function applyListFiltering(
  templates: Doc<"prescriptionTemplates">[],
  medicationsByTemplate: Map<
    Id<"prescriptionTemplates">,
    Doc<"prescriptionTemplateMedications">[]
  >,
  args: { search?: string; filter?: string },
): Doc<"prescriptionTemplates">[] {
  const searchTerm = normalizeSearchTerm(args.search);
  const normalizedFilter = args.filter?.trim();

  return templates.filter((template) => {
    if (searchTerm !== null) {
      const meds = medicationsByTemplate.get(template._id) ?? [];
      const matchesName = searchTextIncludes(template.name, searchTerm);
      const matchesMed = meds.some((med) =>
        searchTextIncludes(med.drugName, searchTerm),
      );
      if (!matchesName && !matchesMed) {
        return false;
      }
    }

    if (normalizedFilter) {
      const match = parseSimpleFilter(normalizedFilter);
      if (match) {
        const meds = medicationsByTemplate.get(template._id) ?? [];
        if (!matchesFilter(meds.length, match.operator, match.value)) {
          return false;
        }
      }
    }

    return true;
  });
}

function parseSimpleFilter(
  raw: string,
): { field: string; operator: string; value: number } | null {
  const parts = raw.split(":");
  if (parts.length !== 3) return null;
  const field = parts[0];
  const operator = parts[1];
  const rawValue = parts[2];
  if (
    field !== "medicationCount" ||
    operator === undefined ||
    rawValue === undefined
  ) {
    return null;
  }
  const value = Number(rawValue);
  if (!Number.isFinite(value)) return null;

  return { field, operator, value };
}

function matchesFilter(
  count: number,
  operator: string,
  value: number,
): boolean {
  switch (operator) {
    case "eq":
      return count === value;
    case "ne":
      return count !== value;
    case "gt":
      return count > value;
    case "gte":
      return count >= value;
    case "lt":
      return count < value;
    case "lte":
      return count <= value;
    default:
      return true;
  }
}

function applySort(
  templates: Doc<"prescriptionTemplates">[],
  medicationsByTemplate: Map<
    Id<"prescriptionTemplates">,
    Doc<"prescriptionTemplateMedications">[]
  >,
  sortBy: string | undefined,
  sortOrder: "asc" | "desc" | undefined,
): Doc<"prescriptionTemplates">[] {
  const direction = sortOrder === "asc" ? 1 : -1;
  const field = sortBy ?? "createdAt";

  const getPrimaryMedField = (
    template: Doc<"prescriptionTemplates">,
    key: "dosage" | "route" | "frequency" | "duration",
  ) => {
    const meds = medicationsByTemplate.get(template._id) ?? [];
    const primary = [...meds].sort((a, b) => a.sortOrder - b.sortOrder)[0];
    return primary?.[key] ?? "";
  };

  return [...templates].sort((a, b) => {
    let av: string | number = "";
    let bv: string | number = "";

    switch (field) {
      case "name":
        av = a.name.toLowerCase();
        bv = b.name.toLowerCase();
        break;
      case "createdAt":
        av = a.createdAt;
        bv = b.createdAt;
        break;
      case "updatedAt":
        av = a.updatedAt;
        bv = b.updatedAt;
        break;
      case "dosage":
      case "route":
      case "frequency":
      case "duration":
        av = String(getPrimaryMedField(a, field)).toLowerCase();
        bv = String(getPrimaryMedField(b, field)).toLowerCase();
        break;
      default:
        av = a.updatedAt;
        bv = b.updatedAt;
    }

    if (av < bv) return -1 * direction;
    if (av > bv) return 1 * direction;
    return 0;
  });
}

export const list = clinicQuery({
  args: {
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    sortBy: v.optional(
      v.union(
        v.literal("createdAt"),
        v.literal("updatedAt"),
        v.literal("name"),
        v.literal("dosage"),
        v.literal("route"),
        v.literal("frequency"),
        v.literal("duration"),
      ),
    ),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_READ);

    const allTemplates = await ctx.db
      .query("prescriptionTemplates")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect();

    const activeTemplates = allTemplates.filter(
      (template) => template.deletedAt === undefined,
    );

    const medicationsByTemplate = await loadMedicationsForTemplates(
      ctx,
      activeTemplates.map((t) => t._id),
    );

    const filtered = applyListFiltering(
      activeTemplates,
      medicationsByTemplate,
      { search: args.search, filter: args.filter },
    );

    const sorted = applySort(
      filtered,
      medicationsByTemplate,
      args.sortBy,
      args.sortOrder,
    );

    const page = Math.max(1, args.page ?? 1);
    const limit = Math.max(1, Math.min(100, args.limit ?? 10));
    const total = sorted.length;
    const offset = (page - 1) * limit;
    const pageSlice = sorted.slice(offset, offset + limit);

    const data = pageSlice.map((template) =>
      buildTemplateDto(template, medicationsByTemplate.get(template._id) ?? []),
    );

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
        hasNextPage: offset + limit < total,
        hasPrevPage: page > 1,
      },
    };
  },
});

export const get = clinicQuery({
  args: {
    templateId: v.id("prescriptionTemplates"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_READ);
    const template = await requirePrescriptionTemplate(
      ctx,
      ctx.clinicId,
      args.templateId,
    );

    const medications = await ctx.db
      .query("prescriptionTemplateMedications")
      .withIndex("by_template", (q) => q.eq("templateId", template._id))
      .collect();

    return buildTemplateDto(template, medications);
  },
});

export const create = clinicMutation({
  args: {
    name: v.string(),
    medications: v.array(templateMedicationInput),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_CREATE);

    const name = args.name.trim();
    if (name.length === 0) {
      throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NAME_REQUIRED);
    }

    if (args.medications.length === 0) {
      throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_MEDICATIONS_REQUIRED);
    }

    const trimmedMeds = args.medications
      .slice(0, MAX_MEDICATIONS)
      .map((med, index) => ({
        drugName: med.drugName.trim(),
        dosage: normalizeOptional(med.dosage),
        route: normalizeOptional(med.route),
        frequency: normalizeOptional(med.frequency),
        duration: normalizeOptional(med.duration),
        specialInstructions: normalizeOptional(med.specialInstructions),
        sortOrder: med.sortOrder ?? index,
      }))
      .filter((med) => med.drugName.length > 0);

    if (trimmedMeds.length === 0) {
      throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_MEDICATIONS_REQUIRED);
    }

    const timestamp = now();
    const templateId = await ctx.db.insert("prescriptionTemplates", {
      clinicId: ctx.clinicId,
      name,
      searchText: buildTemplateSearchText({ name }, trimmedMeds),
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    for (const med of trimmedMeds) {
      await ctx.db.insert("prescriptionTemplateMedications", {
        clinicId: ctx.clinicId,
        templateId,
        drugName: med.drugName,
        dosage: med.dosage,
        route: med.route,
        frequency: med.frequency,
        duration: med.duration,
        specialInstructions: med.specialInstructions,
        sortOrder: med.sortOrder,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
    }

    const template = await ctx.db.get(templateId);
    if (!template) {
      throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NOT_FOUND);
    }

    const medications = await ctx.db
      .query("prescriptionTemplateMedications")
      .withIndex("by_template", (q) => q.eq("templateId", template._id))
      .collect();

    return buildTemplateDto(template, medications);
  },
});

export const update = clinicMutation({
  args: {
    templateId: v.id("prescriptionTemplates"),
    name: v.optional(v.string()),
    medications: v.optional(v.array(templateMedicationInput)),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_UPDATE);
    const template = await requirePrescriptionTemplate(
      ctx,
      ctx.clinicId,
      args.templateId,
    );

    const timestamp = now();
    const patch: Partial<Doc<"prescriptionTemplates">> = {
      updatedAt: timestamp,
    };

    if (args.name !== undefined) {
      const nextName = args.name.trim();
      if (nextName.length === 0) {
        throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NAME_REQUIRED);
      }
      patch.name = nextName;
    }

    await ctx.db.patch(template._id, patch);

    if (args.medications !== undefined) {
      if (args.medications.length === 0) {
        throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_MEDICATIONS_REQUIRED);
      }

      const trimmedMeds = args.medications
        .slice(0, MAX_MEDICATIONS)
        .map((med, index) => ({
          drugName: med.drugName.trim(),
          dosage: normalizeOptional(med.dosage),
          route: normalizeOptional(med.route),
          frequency: normalizeOptional(med.frequency),
          duration: normalizeOptional(med.duration),
          specialInstructions: normalizeOptional(med.specialInstructions),
          sortOrder: med.sortOrder ?? index,
        }))
        .filter((med) => med.drugName.length > 0);

      if (trimmedMeds.length === 0) {
        throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_MEDICATIONS_REQUIRED);
      }

      const existing = await ctx.db
        .query("prescriptionTemplateMedications")
        .withIndex("by_template", (q) => q.eq("templateId", template._id))
        .collect();

      for (const med of existing) {
        await ctx.db.delete(med._id);
      }

      for (const med of trimmedMeds) {
        await ctx.db.insert("prescriptionTemplateMedications", {
          clinicId: ctx.clinicId,
          templateId: template._id,
          drugName: med.drugName,
          dosage: med.dosage,
          route: med.route,
          frequency: med.frequency,
          duration: med.duration,
          specialInstructions: med.specialInstructions,
          sortOrder: med.sortOrder,
          createdAt: timestamp,
          updatedAt: timestamp,
        });
      }
    }

    let refreshedTemplate = await ctx.db.get(template._id);
    if (!refreshedTemplate) {
      throw new AppError(ERROR_CODES.MEDICINE_TEMPLATE_NOT_FOUND);
    }

    const medications = await ctx.db
      .query("prescriptionTemplateMedications")
      .withIndex("by_template", (q) => q.eq("templateId", template._id))
      .collect();
    const searchText = buildTemplateSearchText(refreshedTemplate, medications);
    if (refreshedTemplate.searchText !== searchText) {
      await ctx.db.patch(refreshedTemplate._id, { searchText });
      refreshedTemplate = { ...refreshedTemplate, searchText };
    }

    return buildTemplateDto(refreshedTemplate, medications);
  },
});

export const remove = clinicMutation({
  args: {
    templateId: v.id("prescriptionTemplates"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.MEDICINES_DELETE);
    const template = await requirePrescriptionTemplate(
      ctx,
      ctx.clinicId,
      args.templateId,
    );

    await ctx.db.patch(template._id, {
      deletedAt: now(),
      updatedAt: now(),
    });

    return { success: true as const };
  },
});
