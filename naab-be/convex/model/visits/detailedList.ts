import type { Doc, Id } from "../../_generated/dataModel";
import type { ClinicQueryCtx } from "../../functions";
import { buildMeta, clampLimit, clampPage } from "../../lib/listing";
import {
  buildWindowedMeta,
  pageWindowOffset,
  pageWindowReadLimit,
} from "../../lib/pagination";
import { visitScopeFor } from "../authz/dentist";
import { requireAccessiblePatient } from "../authz/patients";
import { getInvoiceForVisit } from "../billing/invoices";
import { buildVisitReadModel, mapLegacyInvoiceStatus } from "../readModels";
import { canListEditableOtherVisits } from "./visibility";

type DetailedVisitStatus =
  | "draft"
  | "scheduled"
  | "completed"
  | "cancelled"
  | "no_show";

type InvoiceStatusFilter = "pending" | "partial" | "paid";

export interface DetailedVisitListArgs {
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
  const dentistKey = resolveDetailedVisitDentistKey(ctx, args);
  if (dentistKey === "empty") {
    return [];
  }

  const scope = visitScopeFor(ctx);
  const includeEditableOthersForPatient =
    args.patientId !== undefined && canListEditableOtherVisits(ctx);
  const isVisitVisible = (visit: Doc<"visits">) => {
    if (visit.clinicId !== ctx.clinicId || visit.deletedAt !== undefined) {
      return false;
    }
    if (scope === "all" || includeEditableOthersForPatient) {
      return true;
    }

    return ctx.dentistId !== null && visit.dentistId === ctx.dentistId;
  };

  if (args.patientId !== undefined) {
    const rows = await ctx.db
      .query("visits")
      .withIndex("by_patient_created_at", (q) =>
        q.eq("patientId", args.patientId!),
      )
      .order("desc")
      .collect();

    return rows.filter(isVisitVisible);
  }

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
  const comparison =
    sortBy === "status"
      ? compareStatuses(
          getVisitReadStatus(left),
          getVisitReadStatus(right),
        )
      : (sortBy === "scheduledAt"
          ? getVisitTimestamp(left)
          : left.createdAt) -
          (sortBy === "scheduledAt"
            ? getVisitTimestamp(right)
            : right.createdAt) ||
        left._creationTime - right._creationTime;

  return sortOrder === "asc" ? comparison : -comparison;
}

function pickBound(
  op: "min" | "max",
  values: Array<number | null | undefined>,
): number | null {
  const numbers = values.filter(
    (value): value is number => typeof value === "number",
  );

  if (numbers.length === 0) {
    return null;
  }

  return op === "min" ? Math.min(...numbers) : Math.max(...numbers);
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

async function hydrateIndexedVisits(
  ctx: ClinicQueryCtx,
  rows: Doc<"visits">[],
  pagination?: { page: number; limit: number },
) {
  const offset = pagination
    ? pageWindowOffset(pagination.page, pagination.limit)
    : 0;
  const limit = pagination?.limit ?? rows.length;
  const pageVisits = rows.slice(offset, offset + limit);
  const data = await Promise.all(
    pageVisits.map((visit) => buildVisitReadModel(ctx, visit)),
  );

  return {
    data,
    meta: pagination
      ? buildWindowedMeta(rows.length, pagination.page, pagination.limit)
      : buildMeta(rows.length, 1, Math.max(rows.length, 1)),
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

    return hydrateIndexedVisits(ctx, rows, { page, limit });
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

    return hydrateIndexedVisits(ctx, rows, { page, limit });
  }

  const rows = await ctx.db
    .query("visits")
    .withIndex("by_clinic_deleted_created_at", (q) =>
      q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
    )
    .order(sortOrder)
    .take(readLimit);

  return hydrateIndexedVisits(ctx, rows, { page, limit });
}

function scheduledRangeForIndexedVisitList(
  args: DetailedVisitListArgs,
  startMs: number | null,
  endMs: number | null,
  upcomingCutoffMs: number | null,
) {
  const dateRange = dateRangeForFilter(args.date);
  const lowerBound = pickBound("max", [
    0,
    startMs,
    dateRange.startMs,
    args.upcomingOnly === true && upcomingCutoffMs !== null
      ? upcomingCutoffMs + 1
      : null,
  ]);
  const upperExclusive = pickBound("min", [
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
  const hydrate = (rows: Doc<"visits">[]) =>
    hydrateIndexedVisits(
      ctx,
      rows,
      hasPagination ? { page, limit } : undefined,
    );
  const loadRows = async (query: {
    collect: () => Promise<Doc<"visits">[]>;
    take: (n: number) => Promise<Doc<"visits">[]>;
  }) => {
    const rows =
      readLimit === null ? await query.collect() : await query.take(readLimit);

    return hydrate(rows);
  };

  if (dentistKey !== null && rawStatus !== undefined) {
    return loadRows(
      ctx.db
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
        .order(sortOrder),
    );
  }

  if (dentistKey !== null) {
    return loadRows(
      ctx.db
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
        .order(sortOrder),
    );
  }

  if (rawStatus !== undefined) {
    return loadRows(
      ctx.db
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
        .order(sortOrder),
    );
  }

  return loadRows(
    ctx.db
      .query("visits")
      .withIndex("by_clinic_deleted_scheduled_at", (q) => {
        const base = q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined);
        return upperExclusive === null
          ? base.gte("scheduledAt", lowerBound ?? 0)
          : base
              .gte("scheduledAt", lowerBound ?? 0)
              .lt("scheduledAt", upperExclusive);
      })
      .order(sortOrder),
  );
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

export async function buildDetailedVisitList(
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
      invoice: await getInvoiceForVisit(ctx, visit),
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
