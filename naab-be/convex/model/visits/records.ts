import type { Doc, Id } from "../../_generated/dataModel";
import {
  type DentitionMode,
  getDentitionForPatient,
  getDentitionForVisit,
  isValidToothNumberForDentition,
} from "../../lib/clinical";
import type { ClinicMutationCtx } from "../../functions";
import { AppError, ERROR_CODES } from "../../lib/errors";
import { PERMISSIONS } from "../../lib/rbac/constants";
import {
  resolveOwnedDentistTarget,
  requireDentistScopedAccess,
} from "../authz/owned";
import { syncPatientAccess } from "../authz/patientAccess";
import { requireAccessiblePatient } from "../authz/patients";
import {
  requireDentistForClinic,
  resolveDentistUser,
} from "../authz/dentist";
import { requireBranchByExternalId } from "../branches";
import { patientName as formatPatientName } from "../clinical/common";
import { now } from "../../lib/time";
import {
  cascadeDeleteVisit,
  handleVisitTerminalStatus,
  recomputeOwningInvoiceForVisit,
} from "../cascade/visits";
import {
  requireTreatment,
  requireTreatmentPlan,
  requireVisit,
} from "../clinical/records";
import {
  recomputeInvoice,
  recomputePatient,
  recomputeVisit,
} from "../billing/recompute";
import { ensureInvoice, getInvoiceForVisit } from "../billing/invoices";
import { refreshInvoiceSearchText } from "../billing/invoiceSearch";
import { adjustBranchStock } from "../inventory/stock";
import {
  notifyVisitAssigned,
  upsertVisitShiftNotification,
} from "../notifications";
import {
  buildVisitReadModel,
  isVisitInvoiceBillable,
} from "../readModels";
import { createPerfTracker } from "../perf";

async function recomputeVisitBilling(
  ctx: ClinicMutationCtx,
  visit: Doc<"visits">,
) {
  await recomputeVisit(ctx, ctx.clinicId, visit._id);
  const invoice = await getInvoiceForVisit(ctx, visit);
  if (!invoice) {
    return;
  }
  await recomputeInvoice(ctx, ctx.clinicId, invoice._id, ctx.userId);
  await recomputePatient(ctx, ctx.clinicId, visit.patientId);
}

async function requireVisitToothLine(
  ctx: ClinicMutationCtx,
  visitToothTreatmentId: Id<"visitToothTreatments">,
) {
  const line = await ctx.db.get(visitToothTreatmentId);
  if (!line || line.clinicId !== ctx.clinicId) {
    throw new AppError(ERROR_CODES.TREATMENT_NOT_FOUND);
  }
  const visit = await requireVisit(ctx, ctx.clinicId, line.visitId);
  requireDentistScopedAccess(
    ctx,
    visit.dentistId,
    PERMISSIONS.MY_VISITS_UPDATE,
    PERMISSIONS.OTHER_VISITS_UPDATE,
  );

  return { line, visit };
}

async function requireVisitStockLine(
  ctx: ClinicMutationCtx,
  visitStockItemId: Id<"visitStockItems">,
) {
  const line = await ctx.db.get(visitStockItemId);
  if (!line || line.clinicId !== ctx.clinicId) {
    throw new AppError(ERROR_CODES.STOCK_ITEM_NOT_FOUND);
  }
  const visit = await requireVisit(ctx, ctx.clinicId, line.visitId);
  requireDentistScopedAccess(
    ctx,
    visit.dentistId,
    PERMISSIONS.MY_VISITS_UPDATE,
    PERMISSIONS.OTHER_VISITS_UPDATE,
  );

  return { line, visit };
}

type DetailedVisitStatus =
  | "draft"
  | "scheduled"
  | "completed"
  | "cancelled"
  | "no_show";

export function normalizeNullableString(value: string | null | undefined) {
  return value === null ? undefined : value;
}

export function resolveCreateVisitStatus(
  scheduledAt: number | undefined,
  explicitStatus: "draft" | "scheduled" | undefined,
): "draft" | "scheduled" {
  if (explicitStatus === "draft" || scheduledAt === undefined) {
    return "draft";
  }

  return "scheduled";
}

export async function buildVisitMutationResponse<TExtra extends object>(
  ctx: ClinicMutationCtx,
  visitId: Id<"visits">,
  extra: TExtra,
) {
  const visit = await requireVisit(ctx, ctx.clinicId, visitId);

  return {
    ...extra,
    visitId: visit._id,
    patientId: visit.patientId,
    visit: await buildVisitReadModel(ctx, visit),
  };
}

export async function createVisitRecord(
  ctx: ClinicMutationCtx,
  args: {
    patientId: Id<"patients">;
    dentistId?: Id<"dentists">;
    branchId: string;
    treatmentPlanId?: Id<"treatmentPlans">;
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
  const [patient, branch] = await Promise.all([
    requireAccessiblePatient(ctx, args.patientId),
    requireBranchByExternalId(ctx, ctx.clinicId, args.branchId),
    requireDentistForClinic(ctx, ctx.clinicId, dentistId),
  ]);
  if (args.treatmentPlanId) {
    const plan = await requireTreatmentPlan(
      ctx,
      ctx.clinicId,
      args.treatmentPlanId,
    );
    if (plan.dentistId !== dentistId || plan.patientId !== args.patientId) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }
  }

  const createStatus = resolveCreateVisitStatus(
    args.scheduledAt ?? undefined,
    args.status,
  );
  const visitId = await ctx.db.insert("visits", {
    clinicId: ctx.clinicId,
    patientId: args.patientId,
    dentistId,
    branchId: branch._id,
    treatmentPlanId: args.treatmentPlanId,
    title: normalizeNullableString(args.title),
    notes: normalizeNullableString(args.notes),
    dentition: args.dentition ?? getDentitionForPatient(patient),
    status: "scheduled",
    scheduledAt:
      createStatus === "draft" ? undefined : (args.scheduledAt ?? undefined),
    endTime:
      createStatus === "draft" ? undefined : (args.endTime ?? undefined),
    totalPrice: 0,
    createdAt: now(),
    updatedAt: now(),
  });

  const insertedVisit = await ctx.db.get(visitId);
  if (insertedVisit) {
    await syncPatientAccess(ctx, ctx.clinicId, insertedVisit.patientId, [
      dentistId,
    ]);
    await ensureInvoice(
      ctx,
      ctx.clinicId,
      insertedVisit.treatmentPlanId
        ? { treatmentPlanId: insertedVisit.treatmentPlanId }
        : { visitId },
    );
    await fireVisitAssignmentNotification(ctx, {
      visit: insertedVisit,
      dentistId,
      patient,
    });
  }

  await recomputePatient(ctx, ctx.clinicId, args.patientId);

  return buildVisitMutationResponse(ctx, visitId, {});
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

export async function applyVisitUpdateRecord(
  ctx: ClinicMutationCtx,
  args: {
    visitId: Id<"visits">;
    dentistId?: Id<"dentists">;
    branchId?: string;
    title?: string | null;
    notes?: string | null;
    scheduledAt?: number | null;
    endTime?: number | null;
    patientArrived?: boolean;
    patientArrivedAt?: number | null;
    status?: DetailedVisitStatus;
    cancellationReason?: string | null;
  },
) {
  const visit = await requireVisit(ctx, ctx.clinicId, args.visitId);
  requireDentistScopedAccess(
    ctx,
    visit.dentistId,
    PERMISSIONS.MY_VISITS_UPDATE,
    PERMISSIONS.OTHER_VISITS_UPDATE,
  );
  let dentistId = visit.dentistId;
  if (args.dentistId !== undefined) {
    dentistId = resolveOwnedDentistTarget(
      ctx,
      args.dentistId,
      PERMISSIONS.MY_VISITS_UPDATE,
      PERMISSIONS.OTHER_VISITS_UPDATE,
    );
    await requireDentistForClinic(ctx, ctx.clinicId, dentistId);
  }

  const nextBranch = args.branchId
    ? await requireBranchByExternalId(ctx, ctx.clinicId, args.branchId)
    : null;

  if (nextBranch && nextBranch._id !== visit.branchId) {
    const stockItems = await ctx.db
      .query("visitStockItems")
      .withIndex("by_visit", (q) => q.eq("visitId", visit._id))
      .collect();
    for (const item of stockItems) {
      await adjustBranchStock(
        ctx,
        ctx.clinicId,
        visit.branchId,
        item.stockItemId,
        item.quantity,
      );
      await adjustBranchStock(
        ctx,
        ctx.clinicId,
        nextBranch._id,
        item.stockItemId,
        -item.quantity,
      );
    }
  }

  const previousScheduledAt = visit.scheduledAt ?? null;
  const nextScheduledAt =
    args.scheduledAt === null
      ? null
      : (args.scheduledAt ?? visit.scheduledAt ?? null);
  const dentistChanged = dentistId !== visit.dentistId;
  const scheduleChanged =
    args.scheduledAt !== undefined &&
    (args.scheduledAt ?? null) !== (visit.scheduledAt ?? null);
  const patientArrived =
    args.patientArrived !== undefined
      ? args.patientArrived
      : args.patientArrivedAt !== undefined
        ? args.patientArrivedAt !== null
        : undefined;

  const terminalStatus =
    args.status === "completed" ||
    args.status === "cancelled" ||
    args.status === "no_show"
      ? args.status
      : null;
  const wasInvoiceBillable = isVisitInvoiceBillable(visit);

  await ctx.db.patch(visit._id, {
    dentistId,
    branchId: nextBranch?._id ?? visit.branchId,
    title:
      args.title !== undefined
        ? normalizeNullableString(args.title)
        : visit.title,
    notes:
      args.notes !== undefined
        ? normalizeNullableString(args.notes)
        : visit.notes,
    scheduledAt:
      args.status === "draft"
        ? undefined
        : args.scheduledAt !== undefined
          ? (args.scheduledAt ?? undefined)
          : visit.scheduledAt,
    endTime:
      args.endTime !== undefined ? (args.endTime ?? undefined) : visit.endTime,
    patientArrived:
      patientArrived !== undefined ? patientArrived : visit.patientArrived,
    patientArrivedAt:
      patientArrived !== undefined ? undefined : visit.patientArrivedAt,
    cancellationReason:
      args.cancellationReason !== undefined
        ? normalizeNullableString(args.cancellationReason)
        : visit.cancellationReason,
    status:
      args.status === "draft" || args.status === "scheduled"
        ? "scheduled"
        : visit.status,
    updatedAt: now(),
  });
  if (dentistChanged) {
    await syncPatientAccess(ctx, ctx.clinicId, visit.patientId, [
      visit.dentistId,
      dentistId,
    ]);
  }
  const refreshedForSearch = await ctx.db.get(visit._id);
  if (refreshedForSearch) {
    const invoice = await getInvoiceForVisit(ctx, refreshedForSearch);
    if (invoice) {
      await refreshInvoiceSearchText(ctx, invoice._id);
    }
    if (
      !terminalStatus &&
      wasInvoiceBillable !== isVisitInvoiceBillable(refreshedForSearch)
    ) {
      await recomputeOwningInvoiceForVisit(
        ctx,
        ctx.clinicId,
        refreshedForSearch,
        ctx.userId,
      );
    }
  }

  if (terminalStatus && terminalStatus !== visit.status) {
    if (visit.status !== "scheduled") {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    await handleVisitTerminalStatus(
      ctx,
      ctx.clinicId,
      visit._id,
      terminalStatus,
      ctx.userId,
      args.cancellationReason ?? undefined,
    );
  }

  if (dentistChanged || scheduleChanged) {
    const patient = await ctx.db.get(visit.patientId);
    if (patient && patient.deletedAt === undefined) {
      if (dentistChanged) {
        const refreshed = await ctx.db.get(visit._id);
        if (refreshed) {
          await fireVisitAssignmentNotification(ctx, {
            visit: refreshed,
            dentistId,
            patient,
          });
        }
      }

      if (scheduleChanged) {
        const resolved = await resolveDentistUser(ctx, dentistId);
        if (resolved && resolved.userId !== ctx.userId) {
          await upsertVisitShiftNotification(ctx, {
            userId: resolved.userId,
            clinicId: ctx.clinicId,
            actorUserId: ctx.userId,
            visitId: visit._id,
            patientId: patient._id,
            patientName: formatPatientName(patient),
            previousScheduledAt,
            nextScheduledAt,
          });
        }
      }
    }
  }

  await recomputePatient(ctx, ctx.clinicId, visit.patientId);

  return buildVisitMutationResponse(ctx, visit._id, {});
}

export async function removeVisitRecord(
  ctx: ClinicMutationCtx,
  visitId: Id<"visits">,
  options?: { schedulePatientRecompute?: boolean },
) {
  const visit = await requireVisit(ctx, ctx.clinicId, visitId);
  requireDentistScopedAccess(
    ctx,
    visit.dentistId,
    PERMISSIONS.MY_VISITS_DELETE,
    PERMISSIONS.OTHER_VISITS_DELETE,
  );
  await cascadeDeleteVisit(ctx, ctx.clinicId, visit._id, ctx.userId);
  if (options?.schedulePatientRecompute !== false) {
    await recomputePatient(ctx, ctx.clinicId, visit.patientId);
  }

  return { visitId: visit._id, patientId: visit.patientId };
}

export async function addVisitToothTreatmentRecord(
  ctx: ClinicMutationCtx,
  args: {
    visitId: Id<"visits">;
    treatmentId: Id<"treatments">;
    toothNumber: number;
    priceOverride?: number;
  },
) {
  const tracker = createPerfTracker("visits.addVisitToothTreatmentRecord");
  let invoiceFound = false;

  try {
    const visit = await tracker.measure("requireVisit", () =>
      requireVisit(ctx, ctx.clinicId, args.visitId)
    );
    requireDentistScopedAccess(
      ctx,
      visit.dentistId,
      PERMISSIONS.MY_VISITS_UPDATE,
      PERMISSIONS.OTHER_VISITS_UPDATE,
    );
    const treatment = await tracker.measure("requireTreatment", () =>
      requireTreatment(ctx, ctx.clinicId, args.treatmentId)
    );
    if (
      !isValidToothNumberForDentition(
        args.toothNumber,
        getDentitionForVisit(visit),
      )
    ) {
      throw new AppError(ERROR_CODES.INVALID_TOOTH_NUMBER);
    }
    const duplicate = await tracker.measure("checkDuplicate", () =>
      ctx.db
        .query("visitToothTreatments")
        .withIndex("by_visit_tooth_treatment", (q) =>
          q
            .eq("visitId", visit._id)
            .eq("toothNumber", args.toothNumber)
            .eq("treatmentId", treatment._id),
        )
        .unique()
    );
    if (duplicate) {
      throw new AppError(ERROR_CODES.TOOTH_TREATMENT_DUPLICATE);
    }

    const effectivePrice = args.priceOverride ?? treatment.price;
    const lineId = await tracker.measure("insertToothTreatment", () =>
      ctx.db.insert("visitToothTreatments", {
        clinicId: ctx.clinicId,
        visitId: visit._id,
        treatmentId: treatment._id,
        toothNumber: args.toothNumber,
        catalogPrice: treatment.price,
        priceOverride: args.priceOverride,
        effectivePrice,
        createdAt: now(),
        updatedAt: now(),
      })
    );

    const invoice = await tracker.measure("recomputeVisitBilling", async () => {
      await recomputeVisitBilling(ctx, visit);
      return getInvoiceForVisit(ctx, visit);
    });
    invoiceFound = invoice != null;

    return await tracker.measure("buildVisitMutationResponse", () =>
      buildVisitMutationResponse(ctx, visit._id, {
        visitToothTreatmentId: lineId,
      })
    );
  } finally {
    tracker.finish({ invoiceFound });
  }
}

export async function updateVisitToothTreatmentRecord(
  ctx: ClinicMutationCtx,
  args: {
    visitToothTreatmentId: Id<"visitToothTreatments">;
    priceOverride?: number | null;
  },
) {
  const { line, visit } = await requireVisitToothLine(
    ctx,
    args.visitToothTreatmentId,
  );
  const effectivePrice =
    args.priceOverride === null
      ? line.catalogPrice
      : (args.priceOverride ?? line.priceOverride ?? line.catalogPrice);
  await ctx.db.patch(line._id, {
    priceOverride:
      args.priceOverride === null
        ? undefined
        : (args.priceOverride ?? line.priceOverride),
    effectivePrice,
    updatedAt: now(),
  });

  await recomputeVisitBilling(ctx, visit);

  return buildVisitMutationResponse(ctx, visit._id, {
    visitToothTreatmentId: line._id,
  });
}

export async function removeVisitToothTreatmentRecord(
  ctx: ClinicMutationCtx,
  visitToothTreatmentId: Id<"visitToothTreatments">,
) {
  const { line, visit } = await requireVisitToothLine(ctx, visitToothTreatmentId);
  await ctx.db.delete(line._id);
  await recomputeVisitBilling(ctx, visit);

  return buildVisitMutationResponse(ctx, visit._id, {
    removed: true,
  });
}

export async function addVisitStockItemRecord(
  ctx: ClinicMutationCtx,
  args: {
    visitId: Id<"visits">;
    stockItemId: Id<"stockItems">;
    quantity: number;
  },
) {
  const visit = await requireVisit(ctx, ctx.clinicId, args.visitId);
  requireDentistScopedAccess(
    ctx,
    visit.dentistId,
    PERMISSIONS.MY_VISITS_UPDATE,
    PERMISSIONS.OTHER_VISITS_UPDATE,
  );
  const existing = await ctx.db
    .query("visitStockItems")
    .withIndex("by_visit_and_stock_item", (q) =>
      q.eq("visitId", visit._id).eq("stockItemId", args.stockItemId),
    )
    .unique();
  if (existing) {
    await adjustBranchStock(
      ctx,
      ctx.clinicId,
      visit.branchId,
      args.stockItemId,
      -args.quantity,
    );
    await ctx.db.patch(existing._id, {
      quantity: existing.quantity + args.quantity,
      updatedAt: now(),
    });
    return buildVisitMutationResponse(ctx, visit._id, {
      visitStockItemId: existing._id,
    });
  }

  await adjustBranchStock(
    ctx,
    ctx.clinicId,
    visit.branchId,
    args.stockItemId,
    -args.quantity,
  );
  const visitStockItemId = await ctx.db.insert("visitStockItems", {
    clinicId: ctx.clinicId,
    visitId: visit._id,
    stockItemId: args.stockItemId,
    quantity: args.quantity,
    createdAt: now(),
    updatedAt: now(),
  });

  return buildVisitMutationResponse(ctx, visit._id, { visitStockItemId });
}

export async function updateVisitStockItemRecord(
  ctx: ClinicMutationCtx,
  args: {
    visitStockItemId: Id<"visitStockItems">;
    quantity: number;
  },
) {
  const { line, visit } = await requireVisitStockLine(ctx, args.visitStockItemId);
  const delta = args.quantity - line.quantity;
  await adjustBranchStock(
    ctx,
    ctx.clinicId,
    visit.branchId,
    line.stockItemId,
    -delta,
  );
  await ctx.db.patch(line._id, {
    quantity: args.quantity,
    updatedAt: now(),
  });

  return buildVisitMutationResponse(ctx, visit._id, {
    visitStockItemId: line._id,
  });
}

export async function removeVisitStockItemRecord(
  ctx: ClinicMutationCtx,
  visitStockItemId: Id<"visitStockItems">,
) {
  const { line, visit } = await requireVisitStockLine(ctx, visitStockItemId);
  await adjustBranchStock(
    ctx,
    ctx.clinicId,
    visit.branchId,
    line.stockItemId,
    line.quantity,
  );
  await ctx.db.delete(line._id);
  return buildVisitMutationResponse(ctx, visit._id, {
    removed: true,
  });
}