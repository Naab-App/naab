import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import {
  clinicMutation,
  clinicQuery,
  type ClinicMutationCtx,
  type ClinicQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import {
  type BackendFilterRule,
  matchesFilterNode,
  matchesStringRule,
  parseFilterNode,
} from "./lib/listing";
import { PERMISSIONS } from "./lib/rbac/constants";
import {
  resolveOwnedDentistTarget,
  requireDentistScopedAccess,
} from "./model/authz/owned";
import {
  prescriptionScopeFor,
  requireDentistForClinic,
} from "./model/authz/dentist";
import { requireAccessiblePatient } from "./model/authz/patients";
import { now } from "./model/clinical/common";
import { requirePrescription } from "./model/clinical/records";
import { buildPrescriptionReadModel } from "./model/readModels";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";

type PrescriptionReadModel = Awaited<
  ReturnType<typeof buildPrescriptionReadModel>
>;

const prescriptionStatusFilterValidator = v.union(
  v.literal("active"),
  v.literal("cancelled"),
);

function resolveMedicationDrugName(medication: {
  drugName?: string;
  name?: string;
}) {
  const drugName = medication.drugName?.trim() || medication.name?.trim();
  if (!drugName) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  return drugName;
}

async function buildPrescriptionMutationResponse(
  ctx: ClinicMutationCtx,
  prescriptionId: Id<"prescriptions">,
) {
  const prescription = await requirePrescription(
    ctx,
    ctx.clinicId,
    prescriptionId,
  );

  return {
    ...(await buildPrescriptionReadModel(ctx, prescription)),
    prescriptionId,
  };
}

async function listVisiblePrescriptions(ctx: ClinicQueryCtx) {
  const scope = prescriptionScopeFor(ctx);
  if (scope === "none") {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  const prescriptions = await ctx.db
    .query("prescriptions")
    .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
    .collect();

  return prescriptions
    .filter((prescription) => {
      if (prescription.deletedAt !== undefined) {
        return false;
      }
      if (scope === "all") {
        return true;
      }

      return ctx.dentistId !== null && prescription.dentistId === ctx.dentistId;
    })
    .sort((left, right) => right.createdAt - left.createdAt);
}

function matchesPrescriptionSearch(
  row: PrescriptionReadModel,
  search: string | undefined,
): boolean {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  const medicationValues = row.medications.flatMap((medication) => [
    medication.drugName,
    medication.dosage,
    medication.route,
    medication.frequency,
    medication.duration,
    medication.specialInstructions,
  ]);
  const values = [
    row.clinicalDiagnosis,
    row.notes,
    row.dentistName,
    row.status,
    ...medicationValues,
  ];

  return values.some((value) => searchTextIncludes(value, needle));
}

function matchesPrescriptionFilterRule(
  row: PrescriptionReadModel,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "clinicalDiagnosis":
      return matchesStringRule(
        row.clinicalDiagnosis,
        rule.operator,
        rule.value,
      );
    case "status":
      return matchesStringRule(row.status, rule.operator, rule.value);
    case "createdAt":
      return matchesStringRule(row.createdAt, rule.operator, rule.value);
    default:
      return true;
  }
}

export const list = clinicQuery({
  args: {},
  handler: (ctx) => listVisiblePrescriptions(ctx),
});

export const listDetailed = clinicQuery({
  args: {},
  handler: async (ctx) => {
    const prescriptions = await listVisiblePrescriptions(ctx);

    return await Promise.all(
      prescriptions.map((prescription) =>
        buildPrescriptionReadModel(ctx, prescription),
      ),
    );
  },
});

export const listDetailedForPatient = clinicQuery({
  args: {
    patientId: v.id("patients"),
    status: v.optional(prescriptionStatusFilterValidator),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAccessiblePatient(ctx, args.patientId);
    const scope = prescriptionScopeFor(ctx);
    if (scope === "none") {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    const rows = await ctx.db
      .query("prescriptions")
      .withIndex("by_patient", (q) => q.eq("patientId", args.patientId))
      .collect();

    const visible = rows.filter((prescription) => {
      if (prescription.deletedAt !== undefined) {
        return false;
      }
      if (scope === "all") {
        return true;
      }

      return ctx.dentistId !== null && prescription.dentistId === ctx.dentistId;
    });

    const filterNode = parseFilterNode(args.filter);
    const detailedRows = await Promise.all(
      visible.map((prescription) =>
        buildPrescriptionReadModel(ctx, prescription),
      ),
    );

    return detailedRows.filter(
      (row) =>
        (args.status === undefined || row.status === args.status) &&
        matchesPrescriptionSearch(row, args.search) &&
        matchesFilterNode(row, filterNode, matchesPrescriptionFilterRule),
    );
  },
});

export const get = clinicQuery({
  args: {
    prescriptionId: v.id("prescriptions"),
  },
  handler: async (ctx, args) => {
    const prescription = await requirePrescription(
      ctx,
      ctx.clinicId,
      args.prescriptionId,
    );
    requireDentistScopedAccess(
      ctx,
      prescription.dentistId,
      PERMISSIONS.MY_PRESCRIPTIONS_READ,
      PERMISSIONS.OTHER_PRESCRIPTIONS_READ,
    );

    return await buildPrescriptionReadModel(ctx, prescription);
  },
});

export const create = clinicMutation({
  args: {
    patientId: v.id("patients"),
    dentistId: v.optional(v.id("dentists")),
    clinicalDiagnosis: v.optional(v.string()),
    notes: v.optional(v.string()),
    medications: v.array(
      v.object({
        drugName: v.optional(v.string()),
        name: v.optional(v.string()),
        dosage: v.optional(v.string()),
        route: v.optional(v.string()),
        frequency: v.optional(v.string()),
        duration: v.optional(v.string()),
        specialInstructions: v.optional(v.string()),
        sortOrder: v.optional(v.number()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const dentistId = resolveOwnedDentistTarget(
      ctx,
      args.dentistId,
      PERMISSIONS.MY_PRESCRIPTIONS_CREATE,
      PERMISSIONS.OTHER_PRESCRIPTIONS_CREATE,
    );
    await Promise.all([
      requireAccessiblePatient(ctx, args.patientId),
      requireDentistForClinic(ctx, ctx.clinicId, dentistId),
    ]);
    const createdAt = now();
    const prescriptionId = await ctx.db.insert("prescriptions", {
      clinicId: ctx.clinicId,
      patientId: args.patientId,
      dentistId,
      title: args.clinicalDiagnosis,
      clinicalDiagnosis: args.clinicalDiagnosis,
      notes: args.notes,
      status: "draft",
      createdAt,
      updatedAt: createdAt,
    });
    await Promise.all(
      args.medications.map((medication) => {
        const drugName = resolveMedicationDrugName(medication);

        return ctx.db.insert("prescriptionMedications", {
          clinicId: ctx.clinicId,
          prescriptionId,
          name: drugName,
          drugName,
          dosage: medication.dosage,
          instructions: medication.specialInstructions,
          route: medication.route,
          frequency: medication.frequency,
          duration: medication.duration,
          specialInstructions: medication.specialInstructions,
          sortOrder: medication.sortOrder,
          createdAt,
          updatedAt: createdAt,
        });
      }),
    );

    return await buildPrescriptionMutationResponse(ctx, prescriptionId);
  },
});

export const update = clinicMutation({
  args: {
    prescriptionId: v.id("prescriptions"),
    clinicalDiagnosis: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.union(v.string(), v.null())),
    medications: v.optional(
      v.array(
        v.object({
          drugName: v.optional(v.string()),
          name: v.optional(v.string()),
          dosage: v.optional(v.union(v.string(), v.null())),
          route: v.optional(v.union(v.string(), v.null())),
          frequency: v.optional(v.union(v.string(), v.null())),
          duration: v.optional(v.union(v.string(), v.null())),
          specialInstructions: v.optional(v.union(v.string(), v.null())),
          sortOrder: v.optional(v.number()),
        }),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const prescription = await requirePrescription(
      ctx,
      ctx.clinicId,
      args.prescriptionId,
    );
    requireDentistScopedAccess(
      ctx,
      prescription.dentistId,
      PERMISSIONS.MY_PRESCRIPTIONS_UPDATE,
      PERMISSIONS.OTHER_PRESCRIPTIONS_UPDATE,
    );
    if (prescription.status === "cancelled") {
      throw new AppError(ERROR_CODES.INVOICE_LOCKED);
    }

    await ctx.db.patch(prescription._id, {
      title:
        args.clinicalDiagnosis === undefined
          ? prescription.title
          : (args.clinicalDiagnosis ?? undefined),
      clinicalDiagnosis:
        args.clinicalDiagnosis === undefined
          ? prescription.clinicalDiagnosis
          : (args.clinicalDiagnosis ?? undefined),
      notes:
        args.notes === undefined
          ? prescription.notes
          : (args.notes ?? undefined),
      updatedAt: now(),
    });

    if (args.medications) {
      const existing = await ctx.db
        .query("prescriptionMedications")
        .withIndex("by_prescription", (q) =>
          q.eq("prescriptionId", prescription._id),
        )
        .collect();

      await Promise.all(
        existing.map((medication) => ctx.db.delete(medication._id)),
      );

      const createdAt = now();
      await Promise.all(
        args.medications.map((medication) => {
          const drugName = resolveMedicationDrugName(medication);

          return ctx.db.insert("prescriptionMedications", {
            clinicId: ctx.clinicId,
            prescriptionId: prescription._id,
            name: drugName,
            drugName,
            dosage: medication.dosage ?? undefined,
            instructions: medication.specialInstructions ?? undefined,
            route: medication.route ?? undefined,
            frequency: medication.frequency ?? undefined,
            duration: medication.duration ?? undefined,
            specialInstructions: medication.specialInstructions ?? undefined,
            sortOrder: medication.sortOrder,
            createdAt,
            updatedAt: createdAt,
          });
        }),
      );
    }

    return await buildPrescriptionMutationResponse(ctx, prescription._id);
  },
});

export const issue = clinicMutation({
  args: {
    prescriptionId: v.id("prescriptions"),
  },
  handler: async (ctx, args) => {
    const prescription = await requirePrescription(
      ctx,
      ctx.clinicId,
      args.prescriptionId,
    );
    requireDentistScopedAccess(
      ctx,
      prescription.dentistId,
      PERMISSIONS.MY_PRESCRIPTIONS_ISSUE,
      PERMISSIONS.OTHER_PRESCRIPTIONS_ISSUE,
    );
    await ctx.db.patch(prescription._id, {
      status: "issued",
      issuedAt: now(),
      updatedAt: now(),
    });
    return { prescriptionId: prescription._id };
  },
});

export const remove = clinicMutation({
  args: {
    prescriptionId: v.id("prescriptions"),
  },
  handler: async (ctx, args) => {
    const prescription = await requirePrescription(
      ctx,
      ctx.clinicId,
      args.prescriptionId,
    );
    requireDentistScopedAccess(
      ctx,
      prescription.dentistId,
      PERMISSIONS.MY_PRESCRIPTIONS_DELETE,
      PERMISSIONS.OTHER_PRESCRIPTIONS_DELETE,
    );
    await ctx.db.patch(prescription._id, {
      deletedAt: now(),
      updatedAt: now(),
    });
    return { prescriptionId: prescription._id };
  },
});
