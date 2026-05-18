import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import {
  clinicMutation,
  clinicQuery,
  type ClinicMutationCtx,
  type ClinicQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import {
  type DentitionMode,
  getDentitionForPatient,
  visitDentitionValidator,
} from "./lib/clinical";
import { buildMeta, clampLimit, clampPage } from "./lib/listing";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import {
  resolveOwnedDentistTarget,
  requireDentistScopedAccess,
} from "./model/authz/owned";
import { syncPatientAccess } from "./model/authz/patientAccess";
import {
  requireDentistForClinic,
  resolveDentistUser,
  treatmentPlanScopeFor,
} from "./model/authz/dentist";
import { requireAccessiblePatient } from "./model/authz/patients";
import { requireBranchByExternalId } from "./model/branches";
import {
  getTreatmentPlanSortCreatedAt,
  listLiveVisitsForPlan,
  now,
  patientName as formatPatientName,
} from "./model/clinical/common";
import { cascadeDeleteTreatmentPlan } from "./model/cascade/treatmentPlans";
import { requireTreatmentPlan, requireVisit } from "./model/clinical/records";
import {
  ensureInvoice,
  getInvoiceByTreatmentPlan,
  transferVisitInvoiceToTreatmentPlan,
} from "./model/billing/invoices";
import { refreshInvoiceSearchText } from "./model/billing/invoiceSearch";
import { recomputeInvoice, recomputePatient } from "./model/billing/recompute";
import { notifyVisitAssigned } from "./model/notifications";
import { buildTreatmentPlanReadModel } from "./model/readModels";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";
import { createPerfTracker } from "./model/perf";

function normalizeString(value: string | null | undefined) {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function resolveCreateVisitStatus(
  scheduledAt: number | undefined,
  explicitStatus: "draft" | "scheduled" | undefined,
): "scheduled" {
  if (explicitStatus === "draft" || scheduledAt === undefined) {
    return "scheduled";
  }

  return "scheduled";
}

async function fireVisitAssignmentNotification(
  ctx: ClinicMutationCtx,
  params: {
    visit: Doc<"visits">;
    dentistId: Id<"dentists">;
    patient: Doc<"patients">;
  },
): Promise<void> {
  const resolved = await resolveDentistUser(ctx, params.dentistId);
  if (!resolved) {
    return;
  }
  if (resolved.userId === ctx.userId) {
    return;
  }

  await notifyVisitAssigned(ctx, {
    userId: resolved.userId,
    clinicId: ctx.clinicId,
    actorUserId: ctx.userId,
    visitId: params.visit._id,
    patientId: params.patient._id,
    patientName: formatPatientName(params.patient),
    scheduledAt: params.visit.scheduledAt ?? null,
  });
}

async function createTreatmentPlanVisit(
  ctx: ClinicMutationCtx,
  args: {
    patientId: Id<"patients">;
    treatmentPlanId: Id<"treatmentPlans">;
    dentistId: Id<"dentists">;
    branchId: string;
    title?: string | null;
    notes?: string | null;
    scheduledAt?: number | null;
    endTime?: number | null;
    status?: "draft" | "scheduled";
    dentition?: DentitionMode;
  },
) {
  const dentistId = resolveOwnedDentistTarget(
    ctx,
    args.dentistId,
    PERMISSIONS.MY_VISITS_CREATE,
    PERMISSIONS.OTHER_VISITS_CREATE,
  );
  const [patient, branch, plan] = await Promise.all([
    requireAccessiblePatient(ctx, args.patientId),
    requireBranchByExternalId(ctx, ctx.clinicId, args.branchId),
    requireTreatmentPlan(ctx, ctx.clinicId, args.treatmentPlanId),
  ]);

  if (plan.dentistId !== dentistId || plan.patientId !== args.patientId) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  const visitId = await ctx.db.insert("visits", {
    clinicId: ctx.clinicId,
    patientId: args.patientId,
    dentistId,
    branchId: branch._id,
    treatmentPlanId: args.treatmentPlanId,
    title: normalizeString(args.title),
    notes: normalizeString(args.notes),
    dentition: args.dentition ?? getDentitionForPatient(patient),
    status: resolveCreateVisitStatus(
      args.scheduledAt ?? undefined,
      args.status,
    ),
    scheduledAt: args.scheduledAt ?? undefined,
    endTime: args.endTime ?? undefined,
    totalPrice: 0,
    createdAt: now(),
    updatedAt: now(),
  });

  const insertedVisit = await ctx.db.get(visitId);
  if (insertedVisit) {
    await syncPatientAccess(ctx, ctx.clinicId, insertedVisit.patientId, [
      dentistId,
    ]);
    await ensureInvoice(ctx, ctx.clinicId, {
      treatmentPlanId: args.treatmentPlanId,
    });
    await fireVisitAssignmentNotification(ctx, {
      visit: insertedVisit,
      dentistId,
      patient,
    });
  }

  return visitId;
}

function canListEditableOtherTreatmentPlans(ctx: ClinicQueryCtx): boolean {
  return ctx.permissions.has(PERMISSIONS.OTHER_TREATMENT_PLANS_UPDATE);
}

async function listVisibleTreatmentPlans(
  ctx: ClinicQueryCtx,
  options?: { includeEditableOthers?: boolean },
) {
  const scope = treatmentPlanScopeFor(ctx);
  if (scope === "none") {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
  const includeEditableOthers =
    options?.includeEditableOthers === true &&
    canListEditableOtherTreatmentPlans(ctx);

  const plans = await ctx.db
    .query("treatmentPlans")
    .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
    .collect();

  return plans.filter((plan) => {
    if (plan.deletedAt !== undefined) {
      return false;
    }
    if (scope === "all") {
      return true;
    }
    if (includeEditableOthers) {
      return true;
    }

    return ctx.dentistId !== null && plan.dentistId === ctx.dentistId;
  });
}

async function getTreatmentPlanCreatedSortKey(
  ctx: ClinicQueryCtx,
  plan: Doc<"treatmentPlans">,
) {
  const visits = await listLiveVisitsForPlan(ctx, plan._id);

  return getTreatmentPlanSortCreatedAt(plan, visits);
}

async function getReadableTreatmentPlan(
  ctx: ClinicQueryCtx,
  treatmentPlanId: Doc<"treatmentPlans">["_id"],
) {
  const plan = await requireTreatmentPlan(ctx, ctx.clinicId, treatmentPlanId);
  requireDentistScopedAccess(
    ctx,
    plan.dentistId,
    PERMISSIONS.MY_TREATMENT_PLANS_READ,
    PERMISSIONS.OTHER_TREATMENT_PLANS_READ,
  );

  return plan;
}

export const list = clinicQuery({
  args: {},
  handler: (ctx) => listVisibleTreatmentPlans(ctx),
});

export const get = clinicQuery({
  args: {
    treatmentPlanId: v.id("treatmentPlans"),
  },
  handler: async (ctx, args) =>
    await getReadableTreatmentPlan(ctx, args.treatmentPlanId),
});

export const listDetailed = clinicQuery({
  args: {
    patientId: v.optional(v.id("patients")),
    search: v.optional(v.string()),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    sortBy: v.optional(v.union(v.literal("createdAt"), v.literal("title"))),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: async (ctx, args) => {
    const plans = await listVisibleTreatmentPlans(ctx, {
      includeEditableOthers: args.patientId !== undefined,
    });
    const search = normalizeSearchTerm(args.search);
    const filtered = plans.filter((plan) => {
      if (args.patientId && plan.patientId !== args.patientId) {
        return false;
      }
      if (search === null) {
        return true;
      }

      return searchTextIncludes(plan.title, search);
    });
    const sortBy = args.sortBy ?? "createdAt";
    const sortOrder = args.sortOrder ?? "desc";
    const rows = await Promise.all(
      filtered.map(async (plan) => ({
        plan,
        createdSortKey:
          sortBy === "createdAt"
            ? await getTreatmentPlanCreatedSortKey(ctx, plan)
            : plan.createdAt,
      })),
    );
    rows.sort((left, right) => {
      const comparison =
        sortBy === "title"
          ? (left.plan.title ?? "").localeCompare(right.plan.title ?? "")
          : left.createdSortKey - right.createdSortKey ||
            left.plan._creationTime - right.plan._creationTime;

      return sortOrder === "asc" ? comparison : -comparison;
    });
    const page = clampPage(args.page);
    const limit =
      args.page === undefined && args.limit === undefined
        ? Math.max(rows.length, 1)
        : clampLimit(args.limit, 10);
    const offset = (page - 1) * limit;

    return {
      data: await Promise.all(
        rows
          .slice(offset, offset + limit)
          .map((row) => buildTreatmentPlanReadModel(ctx, row.plan)),
      ),
      meta: buildMeta(rows.length, page, limit),
    };
  },
});

export const getDetailed = clinicQuery({
  args: {
    treatmentPlanId: v.id("treatmentPlans"),
  },
  handler: async (ctx, args) => {
    const plan = await getReadableTreatmentPlan(ctx, args.treatmentPlanId);

    return await buildTreatmentPlanReadModel(ctx, plan);
  },
});

export const create = clinicMutation({
  args: {
    patientId: v.id("patients"),
    dentistId: v.optional(v.id("dentists")),
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
    baseVisitId: v.optional(v.union(v.id("visits"), v.null())),
    additionalVisit: v.optional(
      v.union(
        v.object({
          branchId: v.string(),
          title: v.optional(v.union(v.string(), v.null())),
          notes: v.optional(v.union(v.string(), v.null())),
          scheduledAt: v.optional(v.union(v.number(), v.null())),
          endTime: v.optional(v.union(v.number(), v.null())),
          status: v.optional(
            v.union(v.literal("draft"), v.literal("scheduled")),
          ),
          dentition: v.optional(visitDentitionValidator),
        }),
        v.null(),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const tracker = createPerfTracker("treatmentPlans.create", {
      hasBaseVisit: args.baseVisitId !== undefined && args.baseVisitId !== null,
      hasAdditionalVisit: args.additionalVisit !== undefined,
    });
    const baseVisit =
      args.baseVisitId === undefined || args.baseVisitId === null
        ? null
        : await tracker.measure("loadBaseVisit", () =>
            requireVisit(ctx, ctx.clinicId, args.baseVisitId as Id<"visits">)
          );
    if (baseVisit && baseVisit.patientId !== args.patientId) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    const dentistId = resolveOwnedDentistTarget(
      ctx,
      args.dentistId ?? baseVisit?.dentistId,
      PERMISSIONS.MY_TREATMENT_PLANS_CREATE,
      PERMISSIONS.OTHER_TREATMENT_PLANS_CREATE,
    );
    await tracker.measure("validatePatientAndDentist", () =>
      Promise.all([
        requireAccessiblePatient(ctx, args.patientId),
        requireDentistForClinic(ctx, ctx.clinicId, dentistId),
      ])
    );
    const treatmentPlanId = await tracker.measure("insertTreatmentPlan", () =>
      ctx.db.insert("treatmentPlans", {
        clinicId: ctx.clinicId,
        patientId: args.patientId,
        dentistId,
        title: normalizeString(args.title) ?? "Treatment plan",
        notes: normalizeString(args.notes),
        status: "active",
        createdAt: now(),
        updatedAt: now(),
      })
    );
    await tracker.measure("syncPatientAccess", () =>
      syncPatientAccess(ctx, ctx.clinicId, args.patientId, [dentistId])
    );

    if (baseVisit) {
      await tracker.measure("attachBaseVisitAndInvoice", async () => {
        await ctx.db.patch(baseVisit._id, {
          treatmentPlanId,
          updatedAt: now(),
        });
        const plan = await requireTreatmentPlan(
          ctx,
          ctx.clinicId,
          treatmentPlanId,
        );
        const invoiceId = await transferVisitInvoiceToTreatmentPlan(
          ctx,
          baseVisit,
          plan,
        );
        await recomputeInvoice(ctx, ctx.clinicId, invoiceId, ctx.userId);
      });
    } else {
      await tracker.measure("ensureTreatmentPlanInvoice", () =>
        ensureInvoice(ctx, ctx.clinicId, { treatmentPlanId })
      );
    }

    const additionalVisit = args.additionalVisit;
    const createdVisitId = additionalVisit
      ? await tracker.measure("createAdditionalVisit", () =>
          createTreatmentPlanVisit(ctx, {
            patientId: args.patientId,
            treatmentPlanId,
            dentistId,
            branchId: additionalVisit.branchId,
            title: additionalVisit.title,
            notes: additionalVisit.notes,
            scheduledAt: additionalVisit.scheduledAt,
            endTime: additionalVisit.endTime,
            status: additionalVisit.status,
            dentition: additionalVisit.dentition,
          })
        )
      : null;
    await tracker.measure("recomputePatient", () =>
      recomputePatient(ctx, ctx.clinicId, args.patientId)
    );

    const readModel = await tracker.measure("buildTreatmentPlanReadModel", async () => {
      const plan = await requireTreatmentPlan(ctx, ctx.clinicId, treatmentPlanId);

      return await buildTreatmentPlanReadModel(ctx, plan);
    });
    tracker.finish({ createdVisit: createdVisitId !== null });

    return {
      ...readModel,
      treatmentPlanId,
      createdVisitId,
    };
  },
});

export const update = clinicMutation({
  args: {
    treatmentPlanId: v.id("treatmentPlans"),
    dentistId: v.optional(v.id("dentists")),
    title: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, args) => {
    const plan = await requireTreatmentPlan(
      ctx,
      ctx.clinicId,
      args.treatmentPlanId,
    );
    requireDentistScopedAccess(
      ctx,
      plan.dentistId,
      PERMISSIONS.MY_TREATMENT_PLANS_UPDATE,
      PERMISSIONS.OTHER_TREATMENT_PLANS_UPDATE,
    );
    let dentistId = plan.dentistId;
    if (args.dentistId !== undefined) {
      dentistId = resolveOwnedDentistTarget(
        ctx,
        args.dentistId,
        PERMISSIONS.MY_TREATMENT_PLANS_UPDATE,
        PERMISSIONS.OTHER_TREATMENT_PLANS_UPDATE,
      );
      await requireDentistForClinic(ctx, ctx.clinicId, dentistId);
    }

    await ctx.db.patch(plan._id, {
      dentistId,
      title:
        args.title !== undefined
          ? (normalizeString(args.title) ?? "")
          : plan.title,
      notes:
        args.notes !== undefined ? normalizeString(args.notes) : plan.notes,
      updatedAt: now(),
    });
    if (dentistId !== plan.dentistId) {
      await syncPatientAccess(ctx, ctx.clinicId, plan.patientId, [
        plan.dentistId,
        dentistId,
      ]);
    }
    const invoice = await getInvoiceByTreatmentPlan(ctx, plan._id);
    if (invoice) {
      await refreshInvoiceSearchText(ctx, invoice._id);
    }

    const updatedPlan = await requireTreatmentPlan(ctx, ctx.clinicId, plan._id);

    return await buildTreatmentPlanReadModel(ctx, updatedPlan);
  },
});

export const cancel = clinicMutation({
  args: {
    treatmentPlanId: v.id("treatmentPlans"),
    cancellationReason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const plan = await requireTreatmentPlan(
      ctx,
      ctx.clinicId,
      args.treatmentPlanId,
    );
    requireDentistScopedAccess(
      ctx,
      plan.dentistId,
      PERMISSIONS.MY_TREATMENT_PLANS_UPDATE,
      PERMISSIONS.OTHER_TREATMENT_PLANS_UPDATE,
    );
    await ctx.db.patch(plan._id, {
      status: "cancelled",
      cancelledAt: now(),
      cancellationReason: args.cancellationReason,
      updatedAt: now(),
    });
    return { treatmentPlanId: plan._id };
  },
});

export const remove = clinicMutation({
  args: {
    treatmentPlanId: v.id("treatmentPlans"),
  },
  handler: async (ctx, args) => {
    const plan = await requireTreatmentPlan(
      ctx,
      ctx.clinicId,
      args.treatmentPlanId,
    );
    requireDentistScopedAccess(
      ctx,
      plan.dentistId,
      PERMISSIONS.MY_TREATMENT_PLANS_DELETE,
      PERMISSIONS.OTHER_TREATMENT_PLANS_DELETE,
    );
    await cascadeDeleteTreatmentPlan(ctx, ctx.clinicId, plan._id, ctx.userId);
    await recomputePatient(ctx, ctx.clinicId, plan.patientId);
    return { treatmentPlanId: plan._id };
  },
});
