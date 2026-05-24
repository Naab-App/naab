import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  type DentitionMode,
  getDentitionForPatient,
  getDentitionForVisit,
  getTargetToothNumbers,
  getToothSetKey,
  isValidToothNumberForDentition,
  normalizeToothNumbers,
  normalizeTreatmentScope,
  resolvePlacementTarget,
  type TreatmentScope,
  treatmentScopeValidator,
  visitDentitionValidator,
} from "./lib/clinical";
import {
  clinicMutation,
  clinicQuery,
  type ClinicMutationCtx,
  type ClinicQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { buildMeta, clampLimit, clampPage } from "./lib/listing";
import {
  buildWindowedMeta,
  pageWindowOffset,
  pageWindowReadLimit,
} from "./lib/pagination";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import {
  resolveOwnedDentistTarget,
  requireDentistScopedAccess,
  requireDentistScopedReadAccess,
} from "./model/authz/owned";
import { syncPatientAccess } from "./model/authz/patientAccess";
import { requireAccessiblePatient } from "./model/authz/patients";
import {
  requireDentistForClinic,
  resolveDentistUser,
  visitScopeFor,
} from "./model/authz/dentist";
import { requireBranchByExternalId } from "./model/branches";
import { now, patientName as formatPatientName } from "./model/clinical/common";
import {
  cascadeDeleteVisit,
  handleVisitTerminalStatus,
  recomputeOwningInvoiceForVisit,
} from "./model/cascade/visits";
import {
  requirePatient,
  requireStockItem,
  requireTreatment,
  requireTreatmentPlan,
  requireVisit,
} from "./model/clinical/records";
import {
  recomputeInvoice,
  recomputePatient,
  recomputeVisit,
} from "./model/billing/recompute";
import {
  ensureInvoice,
  getInvoiceByTreatmentPlan,
  getInvoiceByVisit,
} from "./model/billing/invoices";
import { refreshInvoiceSearchText } from "./model/billing/invoiceSearch";
import {
  adjustBranchStock,
  requireSufficientStock,
} from "./model/inventory/stock";
import {
  notifyVisitAssigned,
  notifyVisitCancelledByOther,
  upsertVisitShiftNotification,
} from "./model/notifications";
import {
  buildVisitReadModel,
  isVisitInvoiceBillable,
  mapLegacyInvoiceStatus,
} from "./model/readModels";
import { createPerfTracker } from "./model/perf";

type DetailedVisitStatus =
  | "draft"
  | "scheduled"
  | "completed"
  | "cancelled"
  | "no_show";

type InvoiceStatusFilter = "pending" | "partial" | "paid";

interface DetailedVisitListArgs {
  patientId?: Id<"patients">;
  dentistId?: Id<"dentists">;
  status?: DetailedVisitStatus;
  date?: string;
  start?: string;
  end?: string;
  excludeFinished?: boolean;
  upcomingOnly?: boolean;
  unpaidOnly?: boolean;
  invoiceStatus?: InvoiceStatusFilter;
  currentTimestamp?: number;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "scheduledAt" | "status";
  sortOrder?: "asc" | "desc";
}

function getVisitReadStatus(
  visit: Pick<Doc<"visits">, "status" | "scheduledAt">,
): DetailedVisitStatus {
  if (visit.status === "scheduled" && visit.scheduledAt === undefined) {
    return "draft";
  }

  return visit.status;
}

function isFinishedStatus(status: DetailedVisitStatus) {
  return (
    status === "completed" || status === "cancelled" || status === "no_show"
  );
}

function getVisitTimestamp(
  visit: Pick<Doc<"visits">, "scheduledAt" | "createdAt">,
): number {
  return visit.scheduledAt ?? visit.createdAt;
}

function toTimestamp(value: string | undefined): number | null {
  if (!value) {
    return null;
  }

  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function matchesDateFilter(timestamp: number, date: string | undefined) {
  if (!date) {
    return true;
  }

  return new Date(timestamp).toISOString().slice(0, 10) === date;
}

function compareStatuses(
  left: DetailedVisitStatus,
  right: DetailedVisitStatus,
): number {
  const order: DetailedVisitStatus[] = [
    "draft",
    "scheduled",
    "completed",
    "cancelled",
    "no_show",
  ];

  return order.indexOf(left) - order.indexOf(right);
}

async function loadVisibleVisitCandidatesForDetailedList(
  ctx: ClinicQueryCtx,
  args: { patientId?: Id<"patients">; dentistId?: Id<"dentists"> },
): Promise<Doc<"visits">[]> {
  const scope = visitScopeFor(ctx);
  if (scope === "none") {
    return [];
  }
  const includeEditableOthersForPatient =
    args.patientId !== undefined && canListEditableOtherVisits(ctx);

  if (
    scope !== "all" &&
    !includeEditableOthersForPatient &&
    ctx.dentistId === null
  ) {
    return [];
  }

  const isVisitVisible = (visit: Doc<"visits">) => {
    if (visit.clinicId !== ctx.clinicId || visit.deletedAt !== undefined) {
      return false;
    }
    if (scope === "all") {
      return true;
    }
    if (includeEditableOthersForPatient) {
      return true;
    }

    return ctx.dentistId !== null && visit.dentistId === ctx.dentistId;
  };

  if (args.patientId !== undefined) {
    const patientId = args.patientId;
    const rows = await ctx.db
      .query("visits")
      .withIndex("by_patient_created_at", (q) => q.eq("patientId", patientId))
      .order("desc")
      .collect();

    return rows.filter(isVisitVisible);
  }

  if (
    args.dentistId !== undefined &&
    scope !== "all" &&
    !includeEditableOthersForPatient
  ) {
    if (ctx.dentistId === null || args.dentistId !== ctx.dentistId) {
      return [];
    }
  }

  const dentistKey =
    args.dentistId !== undefined
      ? args.dentistId
      : scope === "all" || includeEditableOthersForPatient
        ? null
        : ctx.dentistId;

  if (dentistKey !== null) {
    const rows = await ctx.db
      .query("visits")
      .withIndex("by_dentist", (q) => q.eq("dentistId", dentistKey))
      .collect();

    return rows.filter(isVisitVisible);
  }

  const rows = await ctx.db
    .query("visits")
    .withIndex("by_clinic_created_at", (q) => q.eq("clinicId", ctx.clinicId))
    .order("desc")
    .collect();

  return rows.filter((visit) => visit.deletedAt === undefined);
}

function compareRawVisitsForDetailedList(
  left: Doc<"visits">,
  right: Doc<"visits">,
  sortBy: "createdAt" | "scheduledAt" | "status",
  sortOrder: "asc" | "desc",
): number {
  let comparison = 0;
  if (sortBy === "status") {
    comparison = compareStatuses(
      getVisitReadStatus(left),
      getVisitReadStatus(right),
    );
  } else {
    const leftTs =
      sortBy === "scheduledAt"
        ? (left.scheduledAt ?? left.createdAt)
        : left.createdAt;
    const rightTs =
      sortBy === "scheduledAt"
        ? (right.scheduledAt ?? right.createdAt)
        : right.createdAt;
    comparison = leftTs - rightTs || left._creationTime - right._creationTime;
  }

  return sortOrder === "asc" ? comparison : -comparison;
}

function maxDefined(values: Array<number | null | undefined>): number | null {
  const numbers = values.filter(
    (value): value is number => typeof value === "number",
  );

  return numbers.length === 0 ? null : Math.max(...numbers);
}

function minDefined(values: Array<number | null | undefined>): number | null {
  const numbers = values.filter(
    (value): value is number => typeof value === "number",
  );

  return numbers.length === 0 ? null : Math.min(...numbers);
}

function dateRangeForFilter(date: string | undefined): {
  startMs: number | null;
  endExclusiveMs: number | null;
} {
  if (!date) {
    return { startMs: null, endExclusiveMs: null };
  }

  const startMs = Date.parse(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(startMs)) {
    return { startMs: null, endExclusiveMs: null };
  }

  return {
    startMs,
    endExclusiveMs: startMs + 24 * 60 * 60 * 1000,
  };
}

function endInclusiveToExclusive(value: number | null): number | null {
  if (value === null) {
    return null;
  }

  return value >= Number.MAX_SAFE_INTEGER ? value : value + 1;
}

function canUseIndexedCreatedVisitPage(args: DetailedVisitListArgs): boolean {
  const sortBy = args.sortBy ?? "createdAt";

  return (
    sortBy === "createdAt" &&
    args.status === undefined &&
    args.date === undefined &&
    args.start === undefined &&
    args.end === undefined &&
    args.excludeFinished !== true &&
    args.upcomingOnly !== true &&
    args.unpaidOnly !== true &&
    args.invoiceStatus === undefined &&
    (args.page !== undefined || args.limit !== undefined)
  );
}

function canUseIndexedScheduledVisitPage(args: DetailedVisitListArgs): boolean {
  const sortBy = args.sortBy ?? "createdAt";
  const hasPagination = args.page !== undefined || args.limit !== undefined;
  const hasBoundedScheduledWindow =
    args.date !== undefined || args.end !== undefined;
  if (
    sortBy !== "scheduledAt" ||
    args.excludeFinished === true ||
    args.unpaidOnly === true ||
    args.invoiceStatus !== undefined
  ) {
    return false;
  }

  if (!hasPagination && !hasBoundedScheduledWindow) {
    return false;
  }

  if (args.upcomingOnly === true) {
    return args.status === undefined || args.status === "scheduled";
  }

  return (
    (args.status !== undefined && args.status !== "draft") ||
    args.date !== undefined ||
    args.start !== undefined ||
    args.end !== undefined
  );
}

function resolveDetailedVisitDentistKey(
  ctx: ClinicQueryCtx,
  args: DetailedVisitListArgs,
): Id<"dentists"> | null | "empty" {
  const scope = visitScopeFor(ctx);
  if (scope === "none") {
    return "empty";
  }

  const includeEditableOthersForPatient =
    args.patientId !== undefined && canListEditableOtherVisits(ctx);
  if (
    scope !== "all" &&
    !includeEditableOthersForPatient &&
    ctx.dentistId === null
  ) {
    return "empty";
  }

  if (
    args.dentistId !== undefined &&
    scope !== "all" &&
    !includeEditableOthersForPatient &&
    args.dentistId !== ctx.dentistId
  ) {
    return "empty";
  }

  return args.dentistId !== undefined
    ? args.dentistId
    : scope === "all" || includeEditableOthersForPatient
      ? null
      : ctx.dentistId;
}

async function hydrateIndexedVisitPage(
  ctx: ClinicQueryCtx,
  rows: Doc<"visits">[],
  page: number,
  limit: number,
) {
  const offset = pageWindowOffset(page, limit);
  const pageVisits = rows.slice(offset, offset + limit);
  const data = await Promise.all(
    pageVisits.map((visit) => buildVisitReadModel(ctx, visit)),
  );

  return {
    data,
    meta: buildWindowedMeta(rows.length, page, limit),
  };
}

async function hydrateIndexedVisitList(
  ctx: ClinicQueryCtx,
  rows: Doc<"visits">[],
) {
  const data = await Promise.all(
    rows.map((visit) => buildVisitReadModel(ctx, visit)),
  );

  return {
    data,
    meta: buildMeta(rows.length, 1, Math.max(rows.length, 1)),
  };
}

function emptyIndexedVisitPage(page: number, limit: number) {
  return {
    data: [],
    meta: buildMeta(0, page, limit),
  };
}

async function buildIndexedCreatedVisitList(
  ctx: ClinicQueryCtx,
  args: DetailedVisitListArgs,
) {
  const page = clampPage(args.page);
  const limit = clampLimit(args.limit, 10, 500);
  const sortOrder = args.sortOrder ?? "desc";
  const readLimit = pageWindowReadLimit(page, limit);
  const dentistKey = resolveDetailedVisitDentistKey(ctx, args);
  if (dentistKey === "empty") {
    return emptyIndexedVisitPage(page, limit);
  }

  if (args.patientId !== undefined) {
    if (dentistKey !== null || args.dentistId !== undefined) {
      return null;
    }

    const patient = await ctx.db.get(args.patientId);
    if (!patient || patient.clinicId !== ctx.clinicId) {
      return emptyIndexedVisitPage(page, limit);
    }

    const rows = await ctx.db
      .query("visits")
      .withIndex("by_patient_deleted_created_at", (q) =>
        q.eq("patientId", args.patientId!).eq("deletedAt", undefined),
      )
      .order(sortOrder)
      .take(readLimit);

    return hydrateIndexedVisitPage(ctx, rows, page, limit);
  }

  if (dentistKey !== null) {
    const rows = await ctx.db
      .query("visits")
      .withIndex("by_clinic_dentist_deleted_created_at", (q) =>
        q
          .eq("clinicId", ctx.clinicId)
          .eq("dentistId", dentistKey)
          .eq("deletedAt", undefined),
      )
      .order(sortOrder)
      .take(readLimit);

    return hydrateIndexedVisitPage(ctx, rows, page, limit);
  }

  const rows = await ctx.db
    .query("visits")
    .withIndex("by_clinic_deleted_created_at", (q) =>
      q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
    )
    .order(sortOrder)
    .take(readLimit);

  return hydrateIndexedVisitPage(ctx, rows, page, limit);
}

function scheduledRangeForIndexedVisitList(
  args: DetailedVisitListArgs,
  startMs: number | null,
  endMs: number | null,
  upcomingCutoffMs: number | null,
) {
  const dateRange = dateRangeForFilter(args.date);
  const lowerBound = maxDefined([
    0,
    startMs,
    dateRange.startMs,
    args.upcomingOnly === true && upcomingCutoffMs !== null
      ? upcomingCutoffMs + 1
      : null,
  ]);
  const upperExclusive = minDefined([
    endInclusiveToExclusive(endMs),
    dateRange.endExclusiveMs,
  ]);

  return { lowerBound, upperExclusive };
}

async function buildIndexedScheduledVisitList(
  ctx: ClinicQueryCtx,
  args: DetailedVisitListArgs,
  startMs: number | null,
  endMs: number | null,
  upcomingCutoffMs: number | null,
) {
  const hasPagination = args.page !== undefined || args.limit !== undefined;
  const page = clampPage(args.page);
  const limit = hasPagination ? clampLimit(args.limit, 10, 500) : 1;
  const sortOrder = args.sortOrder ?? "desc";
  const readLimit = hasPagination ? pageWindowReadLimit(page, limit) : null;
  const dentistKey = resolveDetailedVisitDentistKey(ctx, args);
  if (dentistKey === "empty") {
    return emptyIndexedVisitPage(page, limit);
  }
  if (args.patientId !== undefined) {
    return null;
  }

  const rawStatus = args.upcomingOnly === true ? "scheduled" : args.status;
  if (rawStatus === "draft") {
    return null;
  }
  const { lowerBound, upperExclusive } = scheduledRangeForIndexedVisitList(
    args,
    startMs,
    endMs,
    upcomingCutoffMs,
  );

  if (dentistKey !== null && rawStatus !== undefined) {
    const query = ctx.db
      .query("visits")
      .withIndex("by_clinic_dentist_deleted_status_scheduled_at", (q) => {
        const base = q
          .eq("clinicId", ctx.clinicId)
          .eq("dentistId", dentistKey)
          .eq("deletedAt", undefined)
          .eq("status", rawStatus);
        return upperExclusive === null
          ? base.gte("scheduledAt", lowerBound ?? 0)
          : base
              .gte("scheduledAt", lowerBound ?? 0)
              .lt("scheduledAt", upperExclusive);
      })
      .order(sortOrder);
    const rows =
      readLimit === null ? await query.collect() : await query.take(readLimit);

    return hasPagination
      ? hydrateIndexedVisitPage(ctx, rows, page, limit)
      : hydrateIndexedVisitList(ctx, rows);
  }

  if (dentistKey !== null) {
    const query = ctx.db
      .query("visits")
      .withIndex("by_clinic_dentist_deleted_scheduled_at", (q) => {
        const base = q
          .eq("clinicId", ctx.clinicId)
          .eq("dentistId", dentistKey)
          .eq("deletedAt", undefined);
        return upperExclusive === null
          ? base.gte("scheduledAt", lowerBound ?? 0)
          : base
              .gte("scheduledAt", lowerBound ?? 0)
              .lt("scheduledAt", upperExclusive);
      })
      .order(sortOrder);
    const rows =
      readLimit === null ? await query.collect() : await query.take(readLimit);

    return hasPagination
      ? hydrateIndexedVisitPage(ctx, rows, page, limit)
      : hydrateIndexedVisitList(ctx, rows);
  }

  if (rawStatus !== undefined) {
    const query = ctx.db
      .query("visits")
      .withIndex("by_clinic_deleted_status_scheduled_at", (q) => {
        const base = q
          .eq("clinicId", ctx.clinicId)
          .eq("deletedAt", undefined)
          .eq("status", rawStatus);
        return upperExclusive === null
          ? base.gte("scheduledAt", lowerBound ?? 0)
          : base
              .gte("scheduledAt", lowerBound ?? 0)
              .lt("scheduledAt", upperExclusive);
      })
      .order(sortOrder);
    const rows =
      readLimit === null ? await query.collect() : await query.take(readLimit);

    return hasPagination
      ? hydrateIndexedVisitPage(ctx, rows, page, limit)
      : hydrateIndexedVisitList(ctx, rows);
  }

  const query = ctx.db
    .query("visits")
    .withIndex("by_clinic_deleted_scheduled_at", (q) => {
      const base = q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined);
      return upperExclusive === null
        ? base.gte("scheduledAt", lowerBound ?? 0)
        : base
            .gte("scheduledAt", lowerBound ?? 0)
            .lt("scheduledAt", upperExclusive);
    })
    .order(sortOrder);
  const rows =
    readLimit === null ? await query.collect() : await query.take(readLimit);

  return hasPagination
    ? hydrateIndexedVisitPage(ctx, rows, page, limit)
    : hydrateIndexedVisitList(ctx, rows);
}

async function tryBuildIndexedDetailedVisitList(
  ctx: ClinicQueryCtx,
  args: DetailedVisitListArgs,
  startMs: number | null,
  endMs: number | null,
  upcomingCutoffMs: number | null,
) {
  if (canUseIndexedCreatedVisitPage(args)) {
    return await buildIndexedCreatedVisitList(ctx, args);
  }

  if (canUseIndexedScheduledVisitPage(args)) {
    return await buildIndexedScheduledVisitList(
      ctx,
      args,
      startMs,
      endMs,
      upcomingCutoffMs,
    );
  }

  return null;
}

async function getInvoiceDocForVisit(
  ctx: ClinicQueryCtx,
  visit: Doc<"visits">,
) {
  return visit.treatmentPlanId
    ? getInvoiceByTreatmentPlan(ctx, visit.treatmentPlanId)
    : getInvoiceByVisit(ctx, visit._id);
}

function canListEditableOtherVisits(ctx: ClinicQueryCtx): boolean {
  return ctx.permissions.has(PERMISSIONS.OTHER_VISITS_UPDATE);
}

async function listVisibleVisits(
  ctx: ClinicQueryCtx,
  options?: { includeEditableOthers?: boolean },
) {
  const scope = visitScopeFor(ctx);
  if (scope === "none") {
    return [];
  }
  const includeEditableOthers =
    options?.includeEditableOthers === true && canListEditableOtherVisits(ctx);

  const visits = await ctx.db
    .query("visits")
    .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
    .collect();

  return visits.filter((visit) => {
    if (visit.deletedAt !== undefined) {
      return false;
    }
    if (scope === "all") {
      return true;
    }
    if (includeEditableOthers) {
      return true;
    }

    return ctx.dentistId !== null && visit.dentistId === ctx.dentistId;
  });
}

async function getReadableVisit(
  ctx: ClinicQueryCtx,
  visitId: Doc<"visits">["_id"],
) {
  const visit = await requireVisit(ctx, ctx.clinicId, visitId);
  requireDentistScopedReadAccess(
    ctx,
    visit.dentistId,
    PERMISSIONS.MY_VISITS_READ,
    PERMISSIONS.OTHER_VISITS_READ,
    ERROR_CODES.VISIT_NOT_FOUND,
  );

  return visit;
}

async function buildDetailedVisitList(
  ctx: ClinicQueryCtx,
  args: DetailedVisitListArgs,
) {
  if (args.patientId !== undefined) {
    await requireAccessiblePatient(ctx, args.patientId);
  }

  const startMs = toTimestamp(args.start);
  const endMs = toTimestamp(args.end);
  const upcomingCutoffMs = args.currentTimestamp ?? startMs;

  const indexed = await tryBuildIndexedDetailedVisitList(
    ctx,
    args,
    startMs,
    endMs,
    upcomingCutoffMs,
  );
  if (indexed !== null) {
    return indexed;
  }

  let candidates = await loadVisibleVisitCandidatesForDetailedList(ctx, {
    patientId: args.patientId,
    dentistId: args.dentistId,
  });

  candidates = candidates.filter((visit) => {
    if (args.patientId && visit.patientId !== args.patientId) {
      return false;
    }
    if (args.dentistId && visit.dentistId !== args.dentistId) {
      return false;
    }

    const status = getVisitReadStatus(visit);
    if (args.status && status !== args.status) {
      return false;
    }
    if (args.excludeFinished && isFinishedStatus(status)) {
      return false;
    }

    const timestamp = getVisitTimestamp(visit);
    if (!matchesDateFilter(timestamp, args.date)) {
      return false;
    }
    if (startMs !== null && timestamp < startMs) {
      return false;
    }
    if (endMs !== null && timestamp > endMs) {
      return false;
    }
    if (args.upcomingOnly) {
      if (status !== "scheduled") {
        return false;
      }
      if (visit.scheduledAt === undefined) {
        return false;
      }
      if (upcomingCutoffMs !== null && visit.scheduledAt <= upcomingCutoffMs) {
        return false;
      }
    }

    return true;
  });

  const sortBy = args.sortBy ?? "createdAt";
  const sortOrder = args.sortOrder ?? "desc";
  const needsInvoicePrefilter =
    args.invoiceStatus !== undefined || args.unpaidOnly === true;

  const page = clampPage(args.page);
  const limit =
    args.limit === undefined && args.page === undefined
      ? Math.max(candidates.length, 1)
      : clampLimit(args.limit, 10, 500);

  if (!needsInvoicePrefilter) {
    const sorted = [...candidates].sort((left, right) =>
      compareRawVisitsForDetailedList(left, right, sortBy, sortOrder),
    );
    const offset = (page - 1) * limit;
    const pageVisits = sorted.slice(offset, offset + limit);
    const data = await Promise.all(
      pageVisits.map((visit) => buildVisitReadModel(ctx, visit)),
    );

    return {
      data,
      meta: buildMeta(sorted.length, page, limit),
    };
  }

  const withInvoices = await Promise.all(
    candidates.map(async (visit) => ({
      visit,
      invoice: await getInvoiceDocForVisit(ctx, visit),
    })),
  );

  const afterInvoice = withInvoices.filter(({ visit, invoice }) => {
    if (args.invoiceStatus) {
      if ((mapLegacyInvoiceStatus(invoice) ?? null) !== args.invoiceStatus) {
        return false;
      }
    }
    if (args.unpaidOnly) {
      if (!invoice) {
        if (!(visit.totalPrice > 0)) {
          return false;
        }
      } else if (mapLegacyInvoiceStatus(invoice) === "paid") {
        return false;
      }
    }

    return true;
  });

  const sortedVisits = afterInvoice.map((row) => row.visit);
  sortedVisits.sort((left, right) =>
    compareRawVisitsForDetailedList(left, right, sortBy, sortOrder),
  );

  const offset = (page - 1) * limit;
  const pageVisits = sortedVisits.slice(offset, offset + limit);
  const data = await Promise.all(
    pageVisits.map((visit) => buildVisitReadModel(ctx, visit)),
  );

  return {
    data,
    meta: buildMeta(sortedVisits.length, page, limit),
  };
}

function normalizeNullableString(value: string | null | undefined) {
  return value === null ? undefined : value;
}

function resolveCreateVisitStatus(
  scheduledAt: number | undefined,
  explicitStatus: "draft" | "scheduled" | undefined,
): "draft" | "scheduled" {
  if (explicitStatus === "draft" || scheduledAt === undefined) {
    return "draft";
  }

  return "scheduled";
}

async function buildVisitMutationResponse<TExtra extends object>(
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

async function createVisitRecord(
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

async function applyVisitUpdateRecord(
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
    const invoice = await getInvoiceDocForVisit(ctx, refreshedForSearch);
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

async function removeVisitRecord(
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
    await ctx.scheduler.runAfter(
      0,
      internal.internal.visits.recomputePatientAfterVisitDelete,
      {
        clinicId: ctx.clinicId,
        patientId: visit.patientId,
      },
    );
  }

  return { visitId: visit._id, patientId: visit.patientId };
}

function resolveVisitToothTreatmentPlacement(
  visit: Doc<"visits">,
  treatment: Doc<"treatments">,
  args: {
    toothNumber: number;
    toothNumbers?: number[];
    scope?: TreatmentScope;
  },
): {
  toothNumber: number;
  toothNumbers: number[];
  scope: TreatmentScope;
} {
  const catalogScope = normalizeTreatmentScope(treatment.scope);
  if (args.scope !== undefined) {
    const requestedScope = normalizeTreatmentScope(args.scope);
    if (requestedScope !== catalogScope) {
      throw new AppError(ERROR_CODES.TREATMENT_SCOPE_INVALID);
    }
  }

  const dentition = getDentitionForVisit(visit);
  if (!isValidToothNumberForDentition(args.toothNumber, dentition)) {
    throw new AppError(ERROR_CODES.INVALID_TOOTH_NUMBER);
  }

  const target = resolvePlacementTarget(
    catalogScope,
    args.toothNumber,
    dentition,
  );
  const expectedNumbers = getTargetToothNumbers(target);

  let toothNumbers: number[];
  if (args.toothNumbers?.length) {
    toothNumbers = normalizeToothNumbers(args.toothNumber, args.toothNumbers);
    if (getToothSetKey(toothNumbers) !== getToothSetKey(expectedNumbers)) {
      throw new AppError(ERROR_CODES.TREATMENT_SCOPE_INVALID);
    }
  } else {
    toothNumbers = expectedNumbers;
  }

  for (const tooth of toothNumbers) {
    if (!isValidToothNumberForDentition(tooth, dentition)) {
      throw new AppError(ERROR_CODES.INVALID_TOOTH_NUMBER);
    }
  }

  return {
    toothNumber: toothNumbers[0] ?? args.toothNumber,
    toothNumbers,
    scope: catalogScope,
  };
}

async function findDuplicateVisitToothTreatment(
  ctx: ClinicMutationCtx,
  visitId: Id<"visits">,
  treatmentId: Id<"treatments">,
  toothNumbers: number[],
) {
  const targetKey = `${getToothSetKey(toothNumbers)}:${treatmentId}`;
  const existingLines = await ctx.db
    .query("visitToothTreatments")
    .withIndex("by_visit", (q) => q.eq("visitId", visitId))
    .collect();

  return (
    existingLines.find((line) => {
      const normalized = normalizeToothNumbers(
        line.toothNumber,
        line.toothNumbers,
      );

      return (
        `${getToothSetKey(normalized)}:${line.treatmentId}` === targetKey
      );
    }) ?? null
  );
}

function resolveBatchSyncVisitId(
  visitId: string,
  placeholderVisitIds: ReadonlyMap<string, Id<"visits">>,
): Id<"visits"> {
  const fromPlaceholder = placeholderVisitIds.get(visitId);
  if (fromPlaceholder) {
    return fromPlaceholder;
  }

  if (visitId.startsWith("__temp_") || visitId.startsWith("temp-")) {
    throw new AppError(ERROR_CODES.VISIT_NOT_FOUND);
  }

  return visitId as Id<"visits">;
}

async function addVisitToothTreatmentRecord(
  ctx: ClinicMutationCtx,
  args: {
    visitId: Id<"visits">;
    treatmentId: Id<"treatments">;
    toothNumber: number;
    toothNumbers?: number[];
    scope?: TreatmentScope;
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
    const placement = resolveVisitToothTreatmentPlacement(
      visit,
      treatment,
      args,
    );
    const duplicate = await tracker.measure("checkDuplicate", () =>
      findDuplicateVisitToothTreatment(
        ctx,
        visit._id,
        treatment._id,
        placement.toothNumbers,
      )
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
        toothNumber: placement.toothNumber,
        toothNumbers: placement.toothNumbers,
        scope: placement.scope,
        catalogPrice: treatment.price,
        priceOverride: args.priceOverride,
        effectivePrice,
        createdAt: now(),
        updatedAt: now(),
      })
    );

    await tracker.measure("recomputeVisit", () =>
      recomputeVisit(ctx, ctx.clinicId, visit._id)
    );
    const invoice = await tracker.measure("loadOwningInvoice", () =>
      visit.treatmentPlanId
        ? getInvoiceByTreatmentPlan(ctx, visit.treatmentPlanId)
        : getInvoiceByVisit(ctx, visit._id)
    );
    invoiceFound = invoice != null;
    if (invoice) {
      await tracker.measure("recomputeInvoice", () =>
        recomputeInvoice(ctx, ctx.clinicId, invoice._id, ctx.userId)
      );
      await tracker.measure("recomputePatient", () =>
        recomputePatient(ctx, ctx.clinicId, visit.patientId)
      );
    }

    return await tracker.measure("buildVisitMutationResponse", () =>
      buildVisitMutationResponse(ctx, visit._id, {
        visitToothTreatmentId: lineId,
      })
    );
  } finally {
    tracker.finish({ invoiceFound });
  }
}

async function updateVisitToothTreatmentRecord(
  ctx: ClinicMutationCtx,
  args: {
    visitToothTreatmentId: Id<"visitToothTreatments">;
    priceOverride?: number | null;
  },
) {
  const line = await ctx.db.get(args.visitToothTreatmentId);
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

  await recomputeVisit(ctx, ctx.clinicId, visit._id);
  const invoice = visit.treatmentPlanId
    ? await getInvoiceByTreatmentPlan(ctx, visit.treatmentPlanId)
    : await getInvoiceByVisit(ctx, visit._id);
  if (invoice) {
    await recomputeInvoice(ctx, ctx.clinicId, invoice._id, ctx.userId);
    await recomputePatient(ctx, ctx.clinicId, visit.patientId);
  }

  return buildVisitMutationResponse(ctx, visit._id, {
    visitToothTreatmentId: line._id,
  });
}

async function removeVisitToothTreatmentRecord(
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
  await ctx.db.delete(line._id);
  await recomputeVisit(ctx, ctx.clinicId, visit._id);
  const invoice = visit.treatmentPlanId
    ? await getInvoiceByTreatmentPlan(ctx, visit.treatmentPlanId)
    : await getInvoiceByVisit(ctx, visit._id);
  if (invoice) {
    await recomputeInvoice(ctx, ctx.clinicId, invoice._id, ctx.userId);
    await recomputePatient(ctx, ctx.clinicId, visit.patientId);
  }

  return buildVisitMutationResponse(ctx, visit._id, {
    removed: true,
  });
}

async function addVisitStockItemRecord(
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
  await Promise.all([
    requireStockItem(ctx, ctx.clinicId, args.stockItemId),
    requireSufficientStock(
      ctx,
      ctx.clinicId,
      visit.branchId,
      args.stockItemId,
      args.quantity,
    ),
  ]);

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

async function updateVisitStockItemRecord(
  ctx: ClinicMutationCtx,
  args: {
    visitStockItemId: Id<"visitStockItems">;
    quantity: number;
  },
) {
  const line = await ctx.db.get(args.visitStockItemId);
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
  const delta = args.quantity - line.quantity;
  if (delta > 0) {
    await requireSufficientStock(
      ctx,
      ctx.clinicId,
      visit.branchId,
      line.stockItemId,
      delta,
    );
  }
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

async function removeVisitStockItemRecord(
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

export const listDetailed = clinicQuery({
  args: {
    patientId: v.optional(v.id("patients")),
    dentistId: v.optional(v.id("dentists")),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("scheduled"),
        v.literal("completed"),
        v.literal("cancelled"),
        v.literal("no_show"),
      ),
    ),
    date: v.optional(v.string()),
    start: v.optional(v.string()),
    end: v.optional(v.string()),
    excludeFinished: v.optional(v.boolean()),
    upcomingOnly: v.optional(v.boolean()),
    unpaidOnly: v.optional(v.boolean()),
    currentTimestamp: v.optional(v.number()),
    invoiceStatus: v.optional(
      v.union(v.literal("pending"), v.literal("partial"), v.literal("paid")),
    ),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    sortBy: v.optional(
      v.union(
        v.literal("createdAt"),
        v.literal("scheduledAt"),
        v.literal("status"),
      ),
    ),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: (ctx, args) => buildDetailedVisitList(ctx, args),
});

export const getDetailed = clinicQuery({
  args: {
    visitId: v.id("visits"),
  },
  handler: async (ctx, args) => {
    const visit = await getReadableVisit(ctx, args.visitId);

    return await buildVisitReadModel(ctx, visit);
  },
});

export const getToothHistoryByPatient = clinicQuery({
  args: {
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    await requireAccessiblePatient(ctx, args.patientId);
    const visits = (
      await listVisibleVisits(ctx, { includeEditableOthers: true })
    ).filter((visit) => visit.patientId === args.patientId);
    const detailedVisits = await Promise.all(
      visits.map((visit) => buildVisitReadModel(ctx, visit)),
    );
    const data = detailedVisits
      .flatMap((visit) =>
        visit.toothTreatments.map((treatment) => ({
          id: treatment.id,
          toothNumber: treatment.toothNumber,
          toothNumbers: treatment.toothNumbers,
          scope: treatment.scope,
          treatmentId: treatment.treatmentId,
          treatmentName: treatment.treatmentName,
          treatmentColor: treatment.treatmentColor,
          treatmentCode: treatment.treatmentCode ?? null,
          effectivePrice: treatment.effectivePrice,
          visitId: visit.id,
          visitTitle: visit.title ?? null,
          visitStatus: visit.status,
          visitDentition: visit.dentition,
          visitDate: visit.scheduledAt ?? visit.createdAt,
          dentistName: visit.dentistName ?? null,
        })),
      )
      .sort((a, b) => {
        const aTime = a.visitDate ? new Date(a.visitDate).getTime() : 0;
        const bTime = b.visitDate ? new Date(b.visitDate).getTime() : 0;
        return bTime - aTime;
      });

    return { data };
  },
});

export const getPatientPunctuality = clinicQuery({
  args: {
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    await requireAccessiblePatient(ctx, args.patientId);
    const visits = (
      await listVisibleVisits(ctx, { includeEditableOthers: true })
    ).filter((visit) => visit.patientId === args.patientId);
    const totalVisits = visits.length;
    const noShowVisits = visits.filter(
      (visit) => visit.status === "no_show",
    ).length;
    const completedVisits = visits.filter(
      (visit) => visit.status === "completed",
    ).length;
    const lateVisits = visits.filter((visit) => {
      if (
        typeof visit.scheduledAt !== "number" ||
        typeof visit.patientArrivedAt !== "number"
      ) {
        return false;
      }

      return visit.patientArrivedAt > visit.scheduledAt;
    }).length;
    const totalLateMinutes = visits.reduce((sum, visit) => {
      if (
        typeof visit.scheduledAt !== "number" ||
        typeof visit.patientArrivedAt !== "number"
      ) {
        return sum;
      }

      return (
        sum +
        Math.max(
          0,
          Math.round((visit.patientArrivedAt - visit.scheduledAt) / 60000),
        )
      );
    }, 0);
    const averageLateMinutes =
      lateVisits > 0 ? Math.round(totalLateMinutes / lateVisits) : null;
    const billedVisits = await Promise.all(
      visits.map((visit) =>
        visit.treatmentPlanId
          ? getInvoiceByTreatmentPlan(ctx, visit.treatmentPlanId)
          : getInvoiceByVisit(ctx, visit._id),
      ),
    );
    const paidVisits = billedVisits.filter(
      (invoice) => mapLegacyInvoiceStatus(invoice) === "paid",
    ).length;
    void paidVisits;

    return {
      totalVisits,
      checkedInVisits: completedVisits,
      onTimeVisits: Math.max(0, completedVisits - lateVisits),
      lateVisits,
      noShowVisits,
      averageLateMinutes,
      data: {
        totalVisits,
        checkedInVisits: completedVisits,
        onTimeVisits: Math.max(0, completedVisits - lateVisits),
        lateVisits,
        noShowVisits,
        averageLateMinutes,
      },
    };
  },
});

export const create = clinicMutation({
  args: {
    patientId: v.id("patients"),
    dentistId: v.optional(v.id("dentists")),
    branchId: v.string(),
    treatmentPlanId: v.optional(v.id("treatmentPlans")),
    title: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.union(v.string(), v.null())),
    scheduledAt: v.optional(v.union(v.number(), v.null())),
    endTime: v.optional(v.union(v.number(), v.null())),
    status: v.optional(v.union(v.literal("draft"), v.literal("scheduled"))),
    dentition: v.optional(visitDentitionValidator),
  },
  handler: (ctx, args) => createVisitRecord(ctx, args),
});

export const update = clinicMutation({
  args: {
    visitId: v.id("visits"),
    dentistId: v.optional(v.id("dentists")),
    branchId: v.optional(v.string()),
    title: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.union(v.string(), v.null())),
    scheduledAt: v.optional(v.union(v.number(), v.null())),
    endTime: v.optional(v.union(v.number(), v.null())),
    patientArrived: v.optional(v.boolean()),
    patientArrivedAt: v.optional(v.union(v.number(), v.null())),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("scheduled"),
        v.literal("completed"),
        v.literal("cancelled"),
        v.literal("no_show"),
      ),
    ),
    cancellationReason: v.optional(v.union(v.string(), v.null())),
  },
  handler: (ctx, args) => applyVisitUpdateRecord(ctx, args),
});

export const remove = clinicMutation({
  args: {
    visitId: v.id("visits"),
  },
  handler: (ctx, args) => removeVisitRecord(ctx, args.visitId),
});

export const addToothTreatment = clinicMutation({
  args: {
    visitId: v.id("visits"),
    treatmentId: v.id("treatments"),
    toothNumber: v.number(),
    toothNumbers: v.optional(v.array(v.number())),
    scope: v.optional(treatmentScopeValidator),
    priceOverride: v.optional(v.number()),
  },
  handler: (ctx, args) => addVisitToothTreatmentRecord(ctx, args),
});

export const updateToothTreatment = clinicMutation({
  args: {
    visitToothTreatmentId: v.id("visitToothTreatments"),
    priceOverride: v.optional(v.union(v.number(), v.null())),
  },
  handler: (ctx, args) => updateVisitToothTreatmentRecord(ctx, args),
});

export const removeToothTreatment = clinicMutation({
  args: {
    visitToothTreatmentId: v.id("visitToothTreatments"),
  },
  handler: (ctx, args) =>
    removeVisitToothTreatmentRecord(ctx, args.visitToothTreatmentId),
});

export const batchSync = clinicMutation({
  args: {
    patientId: v.id("patients"),
    operations: v.object({
      createVisits: v.optional(
        v.array(
          v.object({
            patientId: v.id("patients"),
            dentistId: v.id("dentists"),
            branchId: v.string(),
            treatmentPlanId: v.optional(
              v.union(v.id("treatmentPlans"), v.null()),
            ),
            title: v.optional(v.union(v.string(), v.null())),
            notes: v.optional(v.union(v.string(), v.null())),
            treatmentPriceOverrides: v.optional(v.any()),
            scheduledAt: v.optional(v.union(v.string(), v.null())),
            endTime: v.optional(v.union(v.string(), v.null())),
            dentition: v.optional(visitDentitionValidator),
            clientTempId: v.optional(v.string()),
          }),
        ),
      ),
      updateVisits: v.optional(
        v.array(
          v.object({
            visitId: v.id("visits"),
            body: v.object({
              title: v.optional(v.union(v.string(), v.null())),
              notes: v.optional(v.union(v.string(), v.null())),
              treatmentPriceOverrides: v.optional(v.any()),
              status: v.optional(
                v.union(
                  v.literal("draft"),
                  v.literal("scheduled"),
                  v.literal("completed"),
                  v.literal("cancelled"),
                  v.literal("no_show"),
                ),
              ),
              scheduledAt: v.optional(v.union(v.string(), v.null())),
              endTime: v.optional(v.union(v.string(), v.null())),
              dentistId: v.optional(v.id("dentists")),
              branchId: v.optional(v.string()),
              cancellationReason: v.optional(v.union(v.string(), v.null())),
              patientArrived: v.optional(v.boolean()),
              patientArrivedAt: v.optional(v.union(v.string(), v.null())),
            }),
          }),
        ),
      ),
      deleteVisitIds: v.optional(v.array(v.id("visits"))),
      addTreatments: v.optional(
        v.array(
          v.object({
            visitId: v.string(),
            body: v.object({
              toothNumber: v.number(),
              toothNumbers: v.optional(v.array(v.number())),
              scope: v.optional(treatmentScopeValidator),
              treatmentId: v.id("treatments"),
              priceOverride: v.optional(v.union(v.number(), v.null())),
            }),
          }),
        ),
      ),
      removeTreatmentIds: v.optional(v.array(v.id("visitToothTreatments"))),
      updateTreatments: v.optional(
        v.array(
          v.object({
            toothTreatmentId: v.id("visitToothTreatments"),
            priceOverride: v.union(v.number(), v.null()),
          }),
        ),
      ),
      addStockItems: v.optional(
        v.array(
          v.object({
            visitId: v.string(),
            stockItemId: v.id("stockItems"),
            quantity: v.number(),
          }),
        ),
      ),
      removeStockItemIds: v.optional(v.array(v.id("visitStockItems"))),
      updateStockItems: v.optional(
        v.array(
          v.object({
            id: v.id("visitStockItems"),
            quantity: v.number(),
          }),
        ),
      ),
    }),
    syncInvoices: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const tracker = createPerfTracker("visits.batchSync", {
      createVisitCount: args.operations.createVisits?.length ?? 0,
      updateVisitCount: args.operations.updateVisits?.length ?? 0,
      deleteVisitCount: args.operations.deleteVisitIds?.length ?? 0,
      addTreatmentCount: args.operations.addTreatments?.length ?? 0,
      removeTreatmentCount: args.operations.removeTreatmentIds?.length ?? 0,
      updateTreatmentCount: args.operations.updateTreatments?.length ?? 0,
      addStockItemCount: args.operations.addStockItems?.length ?? 0,
      removeStockItemCount: args.operations.removeStockItemIds?.length ?? 0,
      updateStockItemCount: args.operations.updateStockItems?.length ?? 0,
    });
    const placeholderVisitIds = new Map<string, Id<"visits">>();
    const createdVisitIds: Id<"visits">[] = [];
    const createdVisitIdsByClientTempId: Record<string, Id<"visits">> = {};
    const changedVisitIds = new Set<Id<"visits">>();
    const removedVisitIds = new Set<Id<"visits">>();

    const markVisitChanged = (visitId: Id<"visits">) => {
      if (!removedVisitIds.has(visitId)) {
        changedVisitIds.add(visitId);
      }
    };

    const markVisitRemoved = (visitId: Id<"visits">) => {
      removedVisitIds.add(visitId);
      changedVisitIds.delete(visitId);
    };

    for (const [index, visit] of (
      args.operations.createVisits ?? []
    ).entries()) {
      const created = await createVisitRecord(ctx, {
        patientId: visit.patientId,
        dentistId: visit.dentistId,
        branchId: visit.branchId,
        treatmentPlanId: visit.treatmentPlanId ?? undefined,
        title: visit.title,
        notes: visit.notes,
        scheduledAt: visit.scheduledAt ? Date.parse(visit.scheduledAt) : null,
        endTime: visit.endTime ? Date.parse(visit.endTime) : null,
        status: visit.scheduledAt ? "scheduled" : "draft",
        dentition: visit.dentition,
      });
      const placeholder = `__temp_${index}__`;
      placeholderVisitIds.set(placeholder, created.visitId);
      createdVisitIds.push(created.visitId);
      markVisitChanged(created.visitId);
      if (visit.clientTempId) {
        createdVisitIdsByClientTempId[visit.clientTempId] = created.visitId;
      }
    }

    for (const update of args.operations.updateVisits ?? []) {
      await applyVisitUpdateRecord(ctx, {
        visitId: update.visitId,
        ...update.body,
        scheduledAt:
          update.body.scheduledAt === undefined
            ? undefined
            : update.body.scheduledAt
              ? Date.parse(update.body.scheduledAt)
              : null,
        endTime:
          update.body.endTime === undefined
            ? undefined
            : update.body.endTime
              ? Date.parse(update.body.endTime)
              : null,
        patientArrivedAt:
          update.body.patientArrivedAt === undefined
            ? undefined
            : update.body.patientArrivedAt
              ? Date.parse(update.body.patientArrivedAt)
              : null,
        patientArrived: update.body.patientArrived,
      });
      markVisitChanged(update.visitId);
    }

    for (const visitId of args.operations.deleteVisitIds ?? []) {
      await removeVisitRecord(ctx, visitId, {
        schedulePatientRecompute: false,
      });
      markVisitRemoved(visitId);
    }

    await tracker.measure("addTreatments", async () => {
      for (const treatment of args.operations.addTreatments ?? []) {
        const resolvedVisitId = resolveBatchSyncVisitId(
          treatment.visitId,
          placeholderVisitIds,
        );
        await addVisitToothTreatmentRecord(ctx, {
          visitId: resolvedVisitId,
          treatmentId: treatment.body.treatmentId,
          toothNumber: treatment.body.toothNumber,
          toothNumbers: treatment.body.toothNumbers,
          scope: treatment.body.scope,
          priceOverride:
            treatment.body.priceOverride === null
              ? undefined
              : treatment.body.priceOverride,
        });
        markVisitChanged(resolvedVisitId);
      }
    });

    for (const treatmentId of args.operations.removeTreatmentIds ?? []) {
      const result = await removeVisitToothTreatmentRecord(ctx, treatmentId);
      markVisitChanged(result.visitId);
    }

    for (const treatment of args.operations.updateTreatments ?? []) {
      const result = await updateVisitToothTreatmentRecord(ctx, {
        visitToothTreatmentId: treatment.toothTreatmentId,
        priceOverride: treatment.priceOverride,
      });
      markVisitChanged(result.visitId);
    }

    for (const stockItem of args.operations.addStockItems ?? []) {
      const resolvedVisitId = resolveBatchSyncVisitId(
        stockItem.visitId,
        placeholderVisitIds,
      );
      await addVisitStockItemRecord(ctx, {
        visitId: resolvedVisitId,
        stockItemId: stockItem.stockItemId,
        quantity: stockItem.quantity,
      });
      markVisitChanged(resolvedVisitId);
    }

    for (const stockItemId of args.operations.removeStockItemIds ?? []) {
      const result = await removeVisitStockItemRecord(ctx, stockItemId);
      markVisitChanged(result.visitId);
    }

    for (const stockItem of args.operations.updateStockItems ?? []) {
      const result = await updateVisitStockItemRecord(ctx, {
        visitStockItemId: stockItem.id,
        quantity: stockItem.quantity,
      });
      markVisitChanged(result.visitId);
    }

    await tracker.measure("recomputePatient", () =>
      recomputePatient(ctx, ctx.clinicId, args.patientId)
    );

    const changedVisits = await tracker.measure("buildChangedVisits", async () =>
      (
        await Promise.all(
          Array.from(changedVisitIds).map(async (visitId) => {
            if (removedVisitIds.has(visitId)) {
              return null;
            }

            const visit = await ctx.db.get(visitId);
            if (!visit || visit.deletedAt !== undefined) {
              return null;
            }

            return buildVisitReadModel(ctx, visit);
          }),
        )
      ).filter((visit) => visit !== null)
    );

    tracker.finish({
      createdVisitCount: createdVisitIds.length,
      changedVisitCount: changedVisits.length,
      removedVisitCount: removedVisitIds.size,
    });

    return {
      patientId: args.patientId,
      changedVisits,
      removedVisitIds: Array.from(removedVisitIds),
      createdVisitIds,
      createdVisitIdsByClientTempId,
    };
  },
});
