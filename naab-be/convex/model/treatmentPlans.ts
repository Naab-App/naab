import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { ClinicMutationCtx, ClinicQueryCtx } from "../functions";
import {
  type DentitionMode,
  getDentitionForPatient,
  visitDentitionValidator,
} from "../lib/clinical";
import { AppError, ERROR_CODES } from "../lib/errors";
import {
  buildMeta,
  clampLimit,
  clampPage,
  type SortOrder,
} from "../lib/listing";
import { PERMISSIONS } from "../lib/rbac/constants";
import { sortOrderValidator } from "../lib/validators";
import {
  resolveOwnedDentistTarget,
  requireDentistScopedAccess,
} from "./authz/owned";
import { syncPatientAccess } from "./authz/patientAccess";
import {
  requireDentistForClinic,
  resolveDentistUser,
  treatmentPlanScopeFor,
} from "./authz/dentist";
import { requireAccessiblePatient } from "./authz/patients";
import { requireBranchByExternalId } from "./branches";
import {
  getTreatmentPlanSortCreatedAt,
  listLiveVisitsForPlan,
  patientName as formatPatientName,
} from "./clinical/common";
import { now } from "../lib/time";
import { cascadeDeleteTreatmentPlan } from "./cascade/treatmentPlans";
import { requireTreatmentPlan, requireVisit } from "./clinical/records";
import {
  ensureInvoice,
  getInvoiceByTreatmentPlan,
  transferVisitInvoiceToTreatmentPlan,
} from "./billing/invoices";
import { refreshInvoiceSearchText } from "./billing/invoiceSearch";
import { recomputeInvoice, recomputePatient } from "./billing/recompute";
import { notifyVisitAssigned } from "./notifications";
import { buildTreatmentPlanReadModel } from "./readModels";
import { normalizeSearchTerm, searchTextIncludes } from "./searchText";

type TreatmentPlanSortBy = "createdAt" | "title";

interface ListDetailedTreatmentPlansArgs {
  patientId?: Id<"patients">;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: TreatmentPlanSortBy;
  sortOrder?: SortOrder;
}

interface CreateTreatmentPlanArgs {
  patientId: Id<"patients">;
  dentistId?: Id<"dentists">;
  title?: string;
  notes?: string;
  baseVisitId?: Id<"visits"> | null;
  additionalVisit?: {
    branchId: string;
    title?: string | null;
    notes?: string | null;
    scheduledAt?: number | null;
    endTime?: number | null;
    status?: "draft" | "scheduled";
    dentition?: DentitionMode;
  } | null;
}

interface UpdateTreatmentPlanArgs {
  treatmentPlanId: Id<"treatmentPlans">;
  dentistId?: Id<"dentists">;
  title?: string | null;
  notes?: string | null;
}

export const treatmentPlanDetailedListArgs = {
  patientId: v.optional(v.id("patients")),
  search: v.optional(v.string()),
  page: v.optional(v.number()),
  limit: v.optional(v.number()),
  sortBy: v.optional(
    v.union(v.literal("createdAt"), v.literal("title")),
  ),
  sortOrder: v.optional(sortOrderValidator),
};

export const createTreatmentPlanArgs = {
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
};

export const updateTreatmentPlanArgs = {
  treatmentPlanId: v.id("treatmentPlans"),
  dentistId: v.optional(v.id("dentists")),
  title: v.optional(v.union(v.string(), v.null())),
  notes: v.optional(v.union(v.string(), v.null())),
};

function normalizeOptional(
  value: string | null | undefined,
): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function isDraftVisitCreate(
  scheduledAt: number | undefined,
  explicitStatus: "draft" | "scheduled" | undefined,
): boolean {
  return explicitStatus === "draft" || scheduledAt === undefined;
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
  if (!resolved || resolved.userId === ctx.userId) {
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

  const isDraft = isDraftVisitCreate(
    args.scheduledAt ?? undefined,
    args.status,
  );
  const visitId = await ctx.db.insert("visits", {
    clinicId: ctx.clinicId,
    patientId: args.patientId,
    dentistId,
    branchId: branch._id,
    treatmentPlanId: args.treatmentPlanId,
    title: normalizeOptional(args.title),
    notes: normalizeOptional(args.notes),
    dentition: args.dentition ?? getDentitionForPatient(patient),
    status: "scheduled",
    scheduledAt: isDraft ? undefined : (args.scheduledAt ?? undefined),
    endTime: isDraft ? undefined : (args.endTime ?? undefined),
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
    return [];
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
    if (scope === "all" || includeEditableOthers) {
      return true;
    }

    return ctx.dentistId !== null && plan.dentistId === ctx.dentistId;
  });
}

async function getReadableTreatmentPlan(
  ctx: ClinicQueryCtx,
  treatmentPlanId: Id<"treatmentPlans">,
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

export async function listDetailedTreatmentPlans(
  ctx: ClinicQueryCtx,
  args: ListDetailedTreatmentPlansArgs,
) {
  if (args.patientId !== undefined) {
    await requireAccessiblePatient(ctx, args.patientId);
  }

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
          ? getTreatmentPlanSortCreatedAt(
              plan,
              await listLiveVisitsForPlan(ctx, plan._id),
            )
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
}

export async function getDetailedTreatmentPlan(
  ctx: ClinicQueryCtx,
  treatmentPlanId: Id<"treatmentPlans">,
) {
  const plan = await getReadableTreatmentPlan(ctx, treatmentPlanId);

  return await buildTreatmentPlanReadModel(ctx, plan);
}

export async function createTreatmentPlan(
  ctx: ClinicMutationCtx,
  args: CreateTreatmentPlanArgs,
) {
  const baseVisit =
    args.baseVisitId === undefined || args.baseVisitId === null
      ? null
      : await requireVisit(ctx, ctx.clinicId, args.baseVisitId);
  if (baseVisit && baseVisit.patientId !== args.patientId) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  const dentistId = resolveOwnedDentistTarget(
    ctx,
    args.dentistId ?? baseVisit?.dentistId,
    PERMISSIONS.MY_TREATMENT_PLANS_CREATE,
    PERMISSIONS.OTHER_TREATMENT_PLANS_CREATE,
  );
  await Promise.all([
    requireAccessiblePatient(ctx, args.patientId),
    requireDentistForClinic(ctx, ctx.clinicId, dentistId),
  ]);

  const timestamp = now();
  const treatmentPlanId = await ctx.db.insert("treatmentPlans", {
    clinicId: ctx.clinicId,
    patientId: args.patientId,
    dentistId,
    title: normalizeOptional(args.title) ?? "Treatment plan",
    notes: normalizeOptional(args.notes),
    status: "active",
    createdAt: timestamp,
    updatedAt: timestamp,
  });
  await syncPatientAccess(ctx, ctx.clinicId, args.patientId, [dentistId]);

  let plan: Doc<"treatmentPlans"> | null = null;
  if (baseVisit) {
    await ctx.db.patch(baseVisit._id, {
      treatmentPlanId,
      updatedAt: now(),
    });
    plan = await requireTreatmentPlan(ctx, ctx.clinicId, treatmentPlanId);
    const invoiceId = await transferVisitInvoiceToTreatmentPlan(
      ctx,
      baseVisit,
      plan,
    );
    await recomputeInvoice(ctx, ctx.clinicId, invoiceId, ctx.userId);
  } else {
    await ensureInvoice(ctx, ctx.clinicId, { treatmentPlanId });
  }

  const additionalVisit = args.additionalVisit;
  const createdVisitId = additionalVisit
    ? await createTreatmentPlanVisit(ctx, {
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
    : null;
  await recomputePatient(ctx, ctx.clinicId, args.patientId);

  if (plan === null) {
    plan = await requireTreatmentPlan(ctx, ctx.clinicId, treatmentPlanId);
  }
  const readModel = await buildTreatmentPlanReadModel(ctx, plan);

  return {
    ...readModel,
    treatmentPlanId,
    createdVisitId,
  };
}

export async function updateTreatmentPlan(
  ctx: ClinicMutationCtx,
  args: UpdateTreatmentPlanArgs,
) {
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
        ? (normalizeOptional(args.title) ?? "")
        : plan.title,
    notes:
      args.notes !== undefined ? normalizeOptional(args.notes) : plan.notes,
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
}

export async function removeTreatmentPlan(
  ctx: ClinicMutationCtx,
  treatmentPlanId: Id<"treatmentPlans">,
) {
  const plan = await requireTreatmentPlan(ctx, ctx.clinicId, treatmentPlanId);
  requireDentistScopedAccess(
    ctx,
    plan.dentistId,
    PERMISSIONS.MY_TREATMENT_PLANS_DELETE,
    PERMISSIONS.OTHER_TREATMENT_PLANS_DELETE,
  );
  await cascadeDeleteTreatmentPlan(ctx, ctx.clinicId, plan._id, ctx.userId);
  await recomputePatient(ctx, ctx.clinicId, plan.patientId);

  return { treatmentPlanId: plan._id };
}
