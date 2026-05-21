import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { ActiveClinicQueryCtx } from "./functions";
import { activeClinicQuery } from "./functions";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import { invoiceScopeFor, visitScopeFor } from "./model/authz/dentist";
import { filterAccessiblePatients } from "./model/authz/patients";
import { getBranchPublicId, requireBranchByExternalId } from "./model/branches";
import { hasPermission } from "./model/authz/permissions";
import {
  matchesPatientActivity,
  patientActivityFilterValidator,
} from "./model/patientActivity";
import {
  getInvoiceByTreatmentPlan,
  getInvoiceByVisit,
} from "./model/billing/invoices";
import { mapLegacyInvoiceStatus, mapVisitStatus } from "./model/readModels";
import { now } from "./model/clinical/common";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";
import {
  financialAggregatesReady,
  getFinancialCounter,
  listDentistPaymentFactsInPaidAtRange,
  listPaymentFactsInPaidAtRange,
} from "./model/financialAggregates";

function formatPatientName(patient: Doc<"patients">): string {
  return patient.fullName.trim();
}

function toDashboardPatientRow(patient: Doc<"patients">): DashboardPatientRow {
  return {
    id: patient._id,
    fullName: formatPatientName(patient),
    customId: patient.customId ?? null,
    phone: patient.phone ?? null,
    gender: patient.gender ?? null,
    lastVisitAt: patient.lastVisitAt ?? null,
    createdAt: patient.createdAt,
  };
}

const DEFAULT_LOW_STOCK_THRESHOLD = 5;
const DEFAULT_DASHBOARD_PATIENTS_PAGE_SIZE = 10;
const MAX_POPULAR_TREATMENTS = 10;
const POPULAR_TREATMENT_VISIT_STATUSES = ["scheduled", "completed"] as const;

const cashFlowPeriodValidator = v.union(
  v.literal("weekly"),
  v.literal("monthly"),
);

type CashFlowPeriod = "weekly" | "monthly";
type PopularTreatmentRow = { title: string; count: number };
type PaymentFact = Doc<"treasuryPaymentFacts">;

function canReadDashboardInformation(
  permissions: ReadonlySet<string>,
): boolean {
  return hasPermission(permissions, PERMISSIONS.DASHBOARD_READ);
}

async function collectClinicPaymentsInPaidAtBounds(
  ctx: Pick<ActiveClinicQueryCtx, "db" | "clinicId">,
  startMs: number | null,
  endMs: number | null,
): Promise<Doc<"payments">[]> {
  if (startMs !== null && endMs !== null) {
    return ctx.db
      .query("payments")
      .withIndex("by_clinic_paid_at", (q) =>
        q
          .eq("clinicId", ctx.clinicId)
          .gte("paidAt", startMs)
          .lte("paidAt", endMs),
      )
      .collect();
  }
  if (startMs !== null) {
    return ctx.db
      .query("payments")
      .withIndex("by_clinic_paid_at", (q) =>
        q.eq("clinicId", ctx.clinicId).gte("paidAt", startMs),
      )
      .collect();
  }
  if (endMs !== null) {
    return ctx.db
      .query("payments")
      .withIndex("by_clinic_paid_at", (q) =>
        q.eq("clinicId", ctx.clinicId).lte("paidAt", endMs),
      )
      .collect();
  }

  return ctx.db
    .query("payments")
    .withIndex("by_clinic_paid_at", (q) => q.eq("clinicId", ctx.clinicId))
    .collect();
}

function sumLivePaymentFacts(facts: PaymentFact[]): {
  total: number;
  count: number;
} {
  let total = 0;
  let count = 0;
  for (const fact of facts) {
    if (fact.invoiceDeletedAt !== undefined || fact.effectiveAmount <= 0) {
      continue;
    }
    total += fact.effectiveAmount;
    count += 1;
  }

  return { total, count };
}

export const getKpiStats = activeClinicQuery({
  args: {},
  handler: async (ctx) => {
    const dentistId = ctx.dentistId;
    const commissionRate = ctx.commissionRate ?? 0;
    const commissionFraction = commissionRate / 100;
    const invoiceScope = invoiceScopeFor(ctx);
    const visitScope = visitScopeFor(ctx);

    if (dentistId === null) {
      return {
        revenue: { total: 0, paymentsCount: 0 },
        outstandingInvoices: { total: 0, count: 0 },
        myPatients: { count: 0 },
      };
    }

    let revenueTotal = 0;
    let paymentsCount = 0;
    let outstandingTotal = 0;
    let outstandingCount = 0;

    const useAggregates = await financialAggregatesReady(ctx, ctx.clinicId);

    if (invoiceScope !== "none" && useAggregates) {
      const counter = await getFinancialCounter(ctx, {
        clinicId: ctx.clinicId,
        dentistId,
      });
      revenueTotal = (counter?.paymentTotal ?? 0) * commissionFraction;
      paymentsCount = counter?.paymentCount ?? 0;
      outstandingTotal = (counter?.outstandingTotal ?? 0) * commissionFraction;
      outstandingCount =
        commissionFraction > 0 ? (counter?.outstandingCount ?? 0) : 0;
    } else if (invoiceScope !== "none") {
      const invoices = await ctx.db
        .query("invoices")
        .withIndex("by_dentist", (q) => q.eq("dentistId", dentistId))
        .collect();
      const liveInvoices = invoices.filter(
        (invoice) => invoice.deletedAt === undefined,
      );

      for (const invoice of liveInvoices) {
        const outstandingGross = Math.max(
          invoice.totalAmount - invoice.paidAmount,
          0,
        );
        const outstandingShare = outstandingGross * commissionFraction;
        if (outstandingShare > 0) {
          outstandingTotal += outstandingShare;
          outstandingCount += 1;
        }
      }

      const invoiceIdSet = new Set(liveInvoices.map((invoice) => invoice._id));
      const allPayments = await collectClinicPaymentsInPaidAtBounds(
        ctx,
        null,
        null,
      );
      for (const payment of allPayments) {
        if (!invoiceIdSet.has(payment.invoiceId)) {
          continue;
        }
        if (payment.effectiveAmount > 0) {
          revenueTotal += payment.effectiveAmount * commissionFraction;
          paymentsCount += 1;
        }
      }
    }

    const uniquePatientIds = new Set<Id<"patients">>();
    if (visitScope !== "none") {
      const dentistVisits = await ctx.db
        .query("visits")
        .withIndex("by_dentist", (q) => q.eq("dentistId", dentistId))
        .collect();
      for (const visit of dentistVisits) {
        if (visit.deletedAt === undefined) {
          uniquePatientIds.add(visit.patientId);
        }
      }
    }

    return {
      revenue: {
        total: revenueTotal,
        paymentsCount,
      },
      outstandingInvoices: {
        total: outstandingTotal,
        count: outstandingCount,
      },
      myPatients: {
        count: uniquePatientIds.size,
      },
    };
  },
});

export const getSalesStats = activeClinicQuery({
  args: {
    referenceTimestamp: v.number(),
    timezoneOffsetMinutes: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { startMs, endMs, periodStart, periodEnd } = computeMonthBoundsMs(
      args.referenceTimestamp,
      args.timezoneOffsetMinutes,
    );
    const scope = invoiceScopeFor(ctx);

    if (scope === "none") {
      return {
        totalSales: 0,
        totalPayments: 0,
        totalUnpaid: 0,
        period: { start: periodStart, end: periodEnd },
      };
    }

    const useAggregates = await financialAggregatesReady(ctx, ctx.clinicId);

    if (scope === "all" && useAggregates) {
      const [counter, rangeFacts] = await Promise.all([
        getFinancialCounter(ctx, { clinicId: ctx.clinicId }),
        listPaymentFactsInPaidAtRange(ctx, ctx.clinicId, startMs, endMs),
      ]);
      const rangePayments = sumLivePaymentFacts(rangeFacts);

      return {
        totalSales: rangePayments.total,
        totalPayments: rangePayments.count,
        totalUnpaid: counter?.outstandingTotal ?? 0,
        period: { start: periodStart, end: periodEnd },
      };
    }

    if (scope === "all") {
      const invoices = await ctx.db
        .query("invoices")
        .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
        .collect();
      const liveInvoices = invoices.filter(
        (invoice) => invoice.deletedAt === undefined,
      );

      let totalUnpaidAll = 0;
      for (const invoice of liveInvoices) {
        totalUnpaidAll += Math.max(invoice.totalAmount - invoice.paidAmount, 0);
      }

      const invoiceIdSet = new Set(liveInvoices.map((invoice) => invoice._id));
      const rangePayments = await collectClinicPaymentsInPaidAtBounds(
        ctx,
        startMs,
        endMs,
      );

      let totalSalesAll = 0;
      let totalPaymentsAll = 0;
      for (const payment of rangePayments) {
        if (!invoiceIdSet.has(payment.invoiceId)) {
          continue;
        }
        if (payment.effectiveAmount <= 0) {
          continue;
        }
        totalSalesAll += payment.effectiveAmount;
        totalPaymentsAll += 1;
      }

      return {
        totalSales: totalSalesAll,
        totalPayments: totalPaymentsAll,
        totalUnpaid: totalUnpaidAll,
        period: { start: periodStart, end: periodEnd },
      };
    }

    const dentistId = ctx.dentistId;
    const commissionRate = ctx.commissionRate ?? 0;
    const commissionFraction = commissionRate / 100;

    if (dentistId === null) {
      return {
        totalSales: 0,
        totalPayments: 0,
        totalUnpaid: 0,
        period: { start: periodStart, end: periodEnd },
      };
    }

    if (useAggregates) {
      const [counter, rangeFacts] = await Promise.all([
        getFinancialCounter(ctx, {
          clinicId: ctx.clinicId,
          dentistId,
        }),
        listDentistPaymentFactsInPaidAtRange(
          ctx,
          ctx.clinicId,
          dentistId,
          startMs,
          endMs,
        ),
      ]);
      const rangePayments = sumLivePaymentFacts(rangeFacts);

      return {
        totalSales: rangePayments.total * commissionFraction,
        totalPayments: rangePayments.count,
        totalUnpaid: (counter?.outstandingTotal ?? 0) * commissionFraction,
        period: { start: periodStart, end: periodEnd },
      };
    }

    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_dentist", (q) => q.eq("dentistId", dentistId))
      .collect();
    const liveInvoices = invoices.filter(
      (invoice) => invoice.deletedAt === undefined,
    );

    let totalUnpaid = 0;
    for (const invoice of liveInvoices) {
      const outstandingGross = Math.max(
        invoice.totalAmount - invoice.paidAmount,
        0,
      );
      const outstandingShare = outstandingGross * commissionFraction;
      if (outstandingShare > 0) {
        totalUnpaid += outstandingShare;
      }
    }

    const invoiceIdSet = new Set(liveInvoices.map((invoice) => invoice._id));
    const rangePayments = await collectClinicPaymentsInPaidAtBounds(
      ctx,
      startMs,
      endMs,
    );

    let totalSales = 0;
    let totalPayments = 0;
    for (const payment of rangePayments) {
      if (!invoiceIdSet.has(payment.invoiceId)) {
        continue;
      }
      if (payment.effectiveAmount <= 0) {
        continue;
      }
      totalSales += payment.effectiveAmount * commissionFraction;
      totalPayments += 1;
    }

    return {
      totalSales,
      totalPayments,
      totalUnpaid,
      period: { start: periodStart, end: periodEnd },
    };
  },
});

export const getPopularTreatments = activeClinicQuery({
  args: {},
  handler: async (ctx) => {
    if (!canReadDashboardInformation(ctx.permissions)) {
      return { data: [] as PopularTreatmentRow[] };
    }

    const dentistId = ctx.dentistId;
    if (dentistId === null || visitScopeFor(ctx) === "none") {
      return { data: [] as PopularTreatmentRow[] };
    }

    const visitGroups = await Promise.all(
      POPULAR_TREATMENT_VISIT_STATUSES.map((status) =>
        ctx.db
          .query("visits")
          .withIndex("by_clinic_dentist_status", (q) =>
            q
              .eq("clinicId", ctx.clinicId)
              .eq("dentistId", dentistId)
              .eq("status", status),
          )
          .collect(),
      ),
    );
    const performedVisitIds = visitGroups
      .flat()
      .filter((visit) => visit.deletedAt === undefined)
      .map((visit) => visit._id);
    if (performedVisitIds.length === 0) {
      return { data: [] as PopularTreatmentRow[] };
    }

    const treatmentCounts = new Map<Id<"treatments">, number>();
    const lineGroups = await Promise.all(
      performedVisitIds.map((visitId) =>
        ctx.db
          .query("visitToothTreatments")
          .withIndex("by_visit", (q) => q.eq("visitId", visitId))
          .collect(),
      ),
    );

    for (const lines of lineGroups) {
      for (const line of lines) {
        if (line.clinicId !== ctx.clinicId) {
          continue;
        }

        treatmentCounts.set(
          line.treatmentId,
          (treatmentCounts.get(line.treatmentId) ?? 0) + 1,
        );
      }
    }
    if (treatmentCounts.size === 0) {
      return { data: [] as PopularTreatmentRow[] };
    }

    const entries = await Promise.all(
      Array.from(treatmentCounts.entries()).map(
        async ([treatmentId, count]) => {
          const treatment = await ctx.db.get(treatmentId);
          if (
            !treatment ||
            treatment.clinicId !== ctx.clinicId ||
            treatment.deletedAt !== undefined
          ) {
            return null;
          }
          return { title: treatment.name, count };
        },
      ),
    );

    const data = entries
      .filter((entry): entry is PopularTreatmentRow => entry !== null)
      .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title))
      .slice(0, MAX_POPULAR_TREATMENTS);

    return { data };
  },
});

export const getCashFlow = activeClinicQuery({
  args: {
    period: v.optional(cashFlowPeriodValidator),
    referenceTimestamp: v.number(),
  },
  handler: async (ctx, args) => {
    const period: CashFlowPeriod = args.period ?? "weekly";
    const dentistId = ctx.dentistId;
    const commissionRate = ctx.commissionRate ?? 0;
    const commissionFraction = commissionRate / 100;

    const periods = buildCashFlowPeriods(period, args.referenceTimestamp);
    if (
      periods.length === 0 ||
      dentistId === null ||
      invoiceScopeFor(ctx) === "none"
    ) {
      return {
        data: periods.map((bucket) => ({
          periodStart: bucket.periodStart,
          periodEnd: bucket.periodEnd,
          label: bucket.label,
          amount: 0,
          expense: 0,
        })) as CashFlowBucket[],
        total: 0,
        totalExpense: 0,
      };
    }

    const rangeStart = periods[0]!.startMs;
    const rangeEnd = periods[periods.length - 1]!.endMs;

    if (await financialAggregatesReady(ctx, ctx.clinicId)) {
      const rangeFacts = await listDentistPaymentFactsInPaidAtRange(
        ctx,
        ctx.clinicId,
        dentistId,
        rangeStart,
        rangeEnd,
      );
      const paymentsByPeriod = new Map<string, number>();
      for (const fact of rangeFacts) {
        if (fact.invoiceDeletedAt !== undefined || fact.effectiveAmount <= 0) {
          continue;
        }

        const bucket = pickBucket(periods, fact.paidAt);
        if (!bucket) continue;

        const share = fact.effectiveAmount * commissionFraction;
        paymentsByPeriod.set(
          bucket.periodStart,
          (paymentsByPeriod.get(bucket.periodStart) ?? 0) + share,
        );
      }

      let total = 0;
      let totalExpense = 0;
      const data: CashFlowBucket[] = periods.map((bucket) => {
        const amount = paymentsByPeriod.get(bucket.periodStart) ?? 0;
        const expense = 0;
        total += amount;
        totalExpense += expense;
        return {
          periodStart: bucket.periodStart,
          periodEnd: bucket.periodEnd,
          label: bucket.label,
          amount,
          expense,
        };
      });

      return { data, total, totalExpense };
    }

    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_dentist", (q) => q.eq("dentistId", dentistId))
      .collect();
    const liveInvoices = invoices.filter(
      (invoice) => invoice.deletedAt === undefined,
    );

    const invoiceIdSet = new Set(liveInvoices.map((invoice) => invoice._id));
    const paymentsByPeriod = new Map<string, number>();
    const rangePayments = await collectClinicPaymentsInPaidAtBounds(
      ctx,
      rangeStart,
      rangeEnd,
    );
    for (const payment of rangePayments) {
      if (!invoiceIdSet.has(payment.invoiceId)) {
        continue;
      }
      if (payment.effectiveAmount <= 0) continue;

      const bucket = pickBucket(periods, payment.paidAt);
      if (!bucket) continue;

      const share = payment.effectiveAmount * commissionFraction;
      paymentsByPeriod.set(
        bucket.periodStart,
        (paymentsByPeriod.get(bucket.periodStart) ?? 0) + share,
      );
    }

    const expensesByPeriod = new Map<string, number>();

    let total = 0;
    let totalExpense = 0;
    const data: CashFlowBucket[] = periods.map((bucket) => {
      const amount = paymentsByPeriod.get(bucket.periodStart) ?? 0;
      const expense = expensesByPeriod.get(bucket.periodStart) ?? 0;
      total += amount;
      totalExpense += expense;
      return {
        periodStart: bucket.periodStart,
        periodEnd: bucket.periodEnd,
        label: bucket.label,
        amount,
        expense,
      };
    });

    return { data, total, totalExpense };
  },
});

export const getStockOverviewForActiveClinic = activeClinicQuery({
  args: {
    branchId: v.optional(v.string()),
  },
  handler: async (ctx, args) => getStockOverviewForClinic(ctx, args),
});

export const getTodayVisits = activeClinicQuery({
  args: {
    timezoneOffsetMinutes: v.optional(v.number()),
    referenceTimestamp: v.optional(v.number()),
    currentTimestamp: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const dentistId = ctx.dentistId;
    if (dentistId === null || visitScopeFor(ctx) === "none") {
      return [] as TodayVisitRow[];
    }

    const referenceTimestamp = args.referenceTimestamp ?? now();
    const currentTimestamp = args.currentTimestamp ?? now();
    const { startMs, endMs } = computeDayBoundsMs(
      referenceTimestamp,
      args.timezoneOffsetMinutes,
    );
    const queryStartMs = Math.max(startMs, currentTimestamp);

    if (queryStartMs >= endMs) {
      return [] as TodayVisitRow[];
    }

    const dentistVisits = await ctx.db
      .query("visits")
      .withIndex("by_dentist_scheduled_at", (q) =>
        q
          .eq("dentistId", dentistId)
          .gte("scheduledAt", queryStartMs)
          .lt("scheduledAt", endMs),
      )
      .collect();
    const todayVisits = dentistVisits
      .filter((visit) => {
        if (visit.deletedAt !== undefined) return false;
        if (
          visit.status === "completed" ||
          visit.status === "cancelled" ||
          visit.status === "no_show"
        ) {
          return false;
        }
        const scheduled = visit.scheduledAt;
        if (scheduled === undefined) return false;
        return scheduled > currentTimestamp;
      })
      .sort((a, b) => (a.scheduledAt ?? 0) - (b.scheduledAt ?? 0));

    const rows = await Promise.all(
      todayVisits.map(async (visit) => hydrateTodayVisit(ctx, visit)),
    );

    return rows;
  },
});

export const listPatients = activeClinicQuery({
  args: {
    search: v.optional(v.string()),
    activityFilter: v.optional(patientActivityFilterValidator),
    sortBy: v.optional(
      v.union(
        v.literal("fullName"),
        v.literal("phone"),
        v.literal("gender"),
        v.literal("lastVisitAt"),
        v.literal("createdAt"),
      ),
    ),
    sortOrder: v.optional(sortOrderValidator),
    referenceTimestamp: v.optional(v.number()),
    cursor: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, args) => {
    const dentistId = ctx.dentistId;
    const visitScope = visitScopeFor(ctx);
    if (visitScope === "none" || (visitScope === "own" && dentistId === null)) {
      return {
        page: [] as DashboardPatientRow[],
        isDone: true,
        continueCursor: "",
        totalCount: 0,
      };
    }

    const sortBy = args.sortBy ?? "createdAt";
    const sortOrder =
      args.sortOrder ?? (sortBy === "createdAt" ? "desc" : "asc");
    const referenceTimestamp = args.referenceTimestamp ?? now();
    const paginationOpts = {
      cursor: args.cursor ?? null,
      numItems: DEFAULT_DASHBOARD_PATIENTS_PAGE_SIZE,
    };
    const canUseIndexedPatientPage =
      visitScope === "all" &&
      normalizeSearchTerm(args.search) === null &&
      args.activityFilter === undefined &&
      (sortBy === "createdAt" || sortBy === "fullName");

    if (canUseIndexedPatientPage) {
      const query =
        sortBy === "fullName"
          ? ctx.db
              .query("patients")
              .withIndex("by_clinic_deleted_full_name", (q) =>
                q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
              )
          : ctx.db
              .query("patients")
              .withIndex("by_clinic_deleted_created_at", (q) =>
                q.eq("clinicId", ctx.clinicId).eq("deletedAt", undefined),
              );
      const result = await query.order(sortOrder).paginate(paginationOpts);
      const accessiblePage = await filterAccessiblePatients(ctx, result.page);

      return {
        ...result,
        page: accessiblePage.map(toDashboardPatientRow),
        totalCount: accessiblePage.length,
      };
    }

    const allPatients =
      visitScope === "all"
        ? await ctx.db
            .query("patients")
            .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
            .collect()
        : await (async () => {
            const dentistVisits = await ctx.db
              .query("visits")
              .withIndex("by_dentist", (q) => q.eq("dentistId", dentistId!))
              .collect();
            const patientIds = new Set<Id<"patients">>();
            for (const visit of dentistVisits) {
              if (visit.deletedAt === undefined) {
                patientIds.add(visit.patientId);
              }
            }
            const patients = await Promise.all(
              Array.from(patientIds).map((patientId) => ctx.db.get(patientId)),
            );
            return patients.filter(
              (patient): patient is Doc<"patients"> => patient !== null,
            );
          })();
    const livePatients = allPatients.filter(
      (patient) => patient.deletedAt === undefined,
    );
    const accessiblePatients = await filterAccessiblePatients(
      ctx,
      livePatients,
    );

    const search = normalizeSearchTerm(args.search);
    const filteredPatients = accessiblePatients.filter((patient) => {
      if (search !== null) {
        const candidates = [
          patient.fullName,
          patient.phone ?? "",
          patient.customId ?? "",
          patient.email ?? "",
        ];
        if (!candidates.some((c) => searchTextIncludes(c, search))) {
          return false;
        }
      }

      if (
        !matchesPatientActivity(
          patient,
          args.activityFilter,
          referenceTimestamp,
        )
      ) {
        return false;
      }

      return true;
    });

    const rows: DashboardPatientRow[] = filteredPatients.map(
      toDashboardPatientRow,
    );

    const direction = sortOrder === "asc" ? 1 : -1;

    rows.sort((a, b) => {
      let primary = 0;
      switch (sortBy) {
        case "fullName":
          primary = a.fullName.localeCompare(b.fullName) * direction;
          break;
        case "phone":
          primary = (a.phone ?? "").localeCompare(b.phone ?? "") * direction;
          break;
        case "gender":
          primary = (a.gender ?? "").localeCompare(b.gender ?? "") * direction;
          break;
        case "lastVisitAt":
          primary = ((a.lastVisitAt ?? 0) - (b.lastVisitAt ?? 0)) * direction;
          break;
        case "createdAt":
        default:
          primary = (a.createdAt - b.createdAt) * direction;
          break;
      }
      if (primary !== 0) return primary;
      return a.id.localeCompare(b.id);
    });

    const { numItems, cursor } = paginationOpts;
    const startIndex = parsePageCursor(cursor);
    const safeNumItems = Math.max(0, Math.floor(numItems));
    const endIndex = Math.min(rows.length, startIndex + safeNumItems);
    const page = rows.slice(startIndex, endIndex);
    const isDone = endIndex >= rows.length;

    return {
      page,
      isDone,
      continueCursor: isDone ? "" : String(endIndex),
      totalCount: rows.length,
    };
  },
});

function parsePageCursor(cursor: string | null): number {
  if (cursor === null || cursor === "") {
    return 0;
  }
  const parsed = Number.parseInt(cursor, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}

type CashFlowBucket = {
  periodStart: string;
  periodEnd: string;
  label: string;
  amount: number;
  expense: number;
};

type StockCriticalItem = {
  stockItemId: Id<"stockItems">;
  stockItemName: string;
  branchId: string;
  branchName: string;
  quantity: number;
  assetValue: string;
  status: "low_stock" | "out_of_stock";
};

type DashboardPatientRow = {
  id: Id<"patients">;
  fullName: string;
  customId: string | null;
  phone: string | null;
  gender: "male" | "female" | "other" | null;
  lastVisitAt: number | null;
  createdAt: number;
};

type TodayVisitRow = {
  id: Id<"visits">;
  patientId: Id<"patients">;
  dentistId: Id<"dentists">;
  branchId: string;
  organizationId: Id<"clinics">;
  treatmentPlanId: Id<"treatmentPlans"> | null;
  patientName: string;
  dentistName: string;
  status: ReturnType<typeof mapVisitStatus>;
  scheduledAt: number;
  endTime: number | null;
  patientArrived: boolean;
  patientArrivedAt: number | null;
  title: string | null;
  notes: string | null;
  totalPrice: number;
  invoiceId: Id<"invoices"> | null;
  invoiceStatus: ReturnType<typeof mapLegacyInvoiceStatus>;
  invoicePaidAmount: number | null;
};

async function hydrateTodayVisit(
  ctx: ActiveClinicQueryCtx,
  visit: Doc<"visits">,
): Promise<TodayVisitRow> {
  const [patient, dentist, branch, invoice] = await Promise.all([
    ctx.db.get(visit.patientId),
    ctx.db.get(visit.dentistId),
    ctx.db.get(visit.branchId),
    visit.treatmentPlanId
      ? getInvoiceByTreatmentPlan(ctx, visit.treatmentPlanId)
      : getInvoiceByVisit(ctx, visit._id),
  ]);
  const dentistMember = dentist ? await ctx.db.get(dentist.memberId) : null;
  const dentistUser = dentistMember
    ? await ctx.db.get(dentistMember.userId)
    : null;
  const dentistName = dentistUser
    ? [dentistUser.firstName, dentistUser.lastName]
        .filter((v) => !!v)
        .join(" ")
        .trim() ||
      dentistUser.name ||
      dentistUser.email ||
      ""
    : "";

  return {
    id: visit._id,
    patientId: visit.patientId,
    dentistId: visit.dentistId,
    branchId: branch ? getBranchPublicId(branch) : visit.branchId,
    organizationId: visit.clinicId,
    treatmentPlanId: visit.treatmentPlanId ?? null,
    patientName: patient ? formatPatientName(patient) : "",
    dentistName,
    status: mapVisitStatus(visit),
    scheduledAt: visit.scheduledAt ?? 0,
    endTime: visit.endTime ?? null,
    patientArrived:
      visit.patientArrived ?? typeof visit.patientArrivedAt === "number",
    patientArrivedAt: null,
    title: visit.title ?? null,
    notes: visit.notes ?? null,
    totalPrice: visit.totalPrice,
    invoiceId: invoice?._id ?? null,
    invoiceStatus: mapLegacyInvoiceStatus(invoice),
    invoicePaidAmount: invoice?.paidAmount ?? null,
  };
}

function buildCashFlowPeriods(
  period: CashFlowPeriod,
  referenceTimestamp: number,
): {
  periodStart: string;
  periodEnd: string;
  label: string;
  startMs: number;
  endMs: number;
}[] {
  const PERIODS_COUNT = 12;
  const now = new Date(referenceTimestamp);
  const periods: {
    periodStart: string;
    periodEnd: string;
    label: string;
    startMs: number;
    endMs: number;
  }[] = [];

  if (period === "weekly") {
    for (let i = PERIODS_COUNT - 1; i >= 0; i -= 1) {
      const weekStart = startOfWeek(subDays(now, i * 7));
      const weekEnd = new Date(weekStart.getTime());
      weekEnd.setDate(weekEnd.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);
      periods.push({
        periodStart: formatDate(weekStart),
        periodEnd: formatDate(weekEnd),
        label: formatLabel(weekStart, "short"),
        startMs: weekStart.getTime(),
        endMs: weekEnd.getTime(),
      });
    }
  } else {
    for (let i = PERIODS_COUNT - 1; i >= 0; i -= 1) {
      const monthStart = startOfMonth(subMonths(now, i));
      const monthEnd = endOfMonth(monthStart);
      periods.push({
        periodStart: formatDate(monthStart),
        periodEnd: formatDate(monthEnd),
        label: formatLabel(monthStart, "month"),
        startMs: monthStart.getTime(),
        endMs: monthEnd.getTime(),
      });
    }
  }

  return periods;
}

function pickBucket<
  T extends { startMs: number; endMs: number; periodStart: string },
>(periods: T[], timestamp: number): T | null {
  for (const bucket of periods) {
    if (timestamp >= bucket.startMs && timestamp <= bucket.endMs) {
      return bucket;
    }
  }
  return null;
}

function computeMonthBoundsMs(
  referenceTimestamp: number,
  timezoneOffsetMinutes: number | undefined,
): { startMs: number; endMs: number; periodStart: string; periodEnd: string } {
  const offsetMinutes = timezoneOffsetMinutes ?? 0;
  const localNow = referenceTimestamp - offsetMinutes * 60 * 1000;
  const anchor = new Date(localNow);
  const y = anchor.getUTCFullYear();
  const m = anchor.getUTCMonth();
  const startUtc = Date.UTC(y, m, 1, 0, 0, 0, 0);
  const endUtc = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999)).getTime();
  const startMs = startUtc + offsetMinutes * 60 * 1000;
  const endMs = endUtc + offsetMinutes * 60 * 1000;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return {
    startMs,
    endMs,
    periodStart: `${y}-${String(m + 1).padStart(2, "0")}-01`,
    periodEnd: `${y}-${String(m + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
  };
}

function computeDayBoundsMs(
  referenceTimestamp: number,
  timezoneOffsetMinutes: number | undefined,
): { startMs: number; endMs: number } {
  const offsetMinutes = timezoneOffsetMinutes ?? 0;
  const localNow = referenceTimestamp - offsetMinutes * 60 * 1000;
  const local = new Date(localNow);
  local.setUTCHours(0, 0, 0, 0);
  const startLocalMs = local.getTime();
  const startMs = startLocalMs + offsetMinutes * 60 * 1000;
  const endMs = startMs + 24 * 60 * 60 * 1000;
  return { startMs, endMs };
}

function startOfWeek(date: Date): Date {
  const result = new Date(date.getTime());
  const day = result.getDay();
  result.setDate(result.getDate() - day);
  result.setHours(0, 0, 0, 0);
  return result;
}

function startOfMonth(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), 1);
  result.setHours(0, 0, 0, 0);
  return result;
}

function endOfMonth(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  result.setHours(23, 59, 59, 999);
  return result;
}

function subDays(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setDate(result.getDate() - days);
  return result;
}

function subMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  result.setMonth(result.getMonth() - months);
  return result;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatLabel(date: Date, kind: "short" | "month"): string {
  const month = date.toLocaleString("en-US", { month: "short" });
  if (kind === "short") {
    return `${month} ${date.getDate()}`;
  }
  return `${month} ${date.getFullYear()}`;
}

async function getStockOverviewForClinic(
  ctx: Pick<ActiveClinicQueryCtx, "clinicId" | "permissions" | "db">,
  args?: {
    branchId?: string;
  },
) {
  if (!canReadDashboardInformation(ctx.permissions)) {
    return {
      counts: { total: 0, available: 0, lowStock: 0, outOfStock: 0 },
      criticalItems: [] as StockCriticalItem[],
      branches: [] as {
        id: string;
        name: string;
        code: string;
        address: string | null;
      }[],
    };
  }

  const branchFilter = args?.branchId
    ? await requireBranchByExternalId(ctx, ctx.clinicId, args.branchId)
    : null;
  const [stockItems, branches, branchStockRows] = await Promise.all([
    ctx.db
      .query("stockItems")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect(),
    ctx.db
      .query("branches")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect(),
    ctx.db
      .query("branchStock")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect(),
  ]);

  const activeBranches = branches.filter(
    (branch) => branch.deletedAt === undefined,
  );
  const scopedBranches = branchFilter ? [branchFilter] : activeBranches;
  const activeStockItems = stockItems.filter(
    (item) => item.deletedAt === undefined,
  );

  const branchSummaries = activeBranches.map((branch) => ({
    id: getBranchPublicId(branch),
    name: branch.name,
    code: branch.code,
    address: branch.address ?? null,
  }));

  let total = 0;
  let available = 0;
  let lowStock = 0;
  let outOfStock = 0;
  const criticalItems: StockCriticalItem[] = [];

  const stockByItemAndBranch = new Map<string, number>();
  for (const row of branchStockRows) {
    stockByItemAndBranch.set(
      `${row.stockItemId}:${row.branchId}`,
      row.physicalQuantity,
    );
  }

  for (const item of activeStockItems) {
    const threshold = item.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
    const assetValue = String(item.assetValue ?? 0);

    for (const branch of scopedBranches) {
      const quantity =
        stockByItemAndBranch.get(`${item._id}:${branch._id}`) ?? 0;
      total += 1;
      if (quantity <= 0) {
        outOfStock += 1;
        criticalItems.push({
          stockItemId: item._id,
          stockItemName: item.name,
          branchId: getBranchPublicId(branch),
          branchName: branch.name,
          quantity,
          assetValue,
          status: "out_of_stock",
        });
      } else if (quantity <= threshold) {
        lowStock += 1;
        criticalItems.push({
          stockItemId: item._id,
          stockItemName: item.name,
          branchId: getBranchPublicId(branch),
          branchName: branch.name,
          quantity,
          assetValue,
          status: "low_stock",
        });
      } else {
        available += 1;
      }
    }
  }

  criticalItems.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === "out_of_stock" ? -1 : 1;
    }
    if (a.quantity !== b.quantity) {
      return a.quantity - b.quantity;
    }
    return a.stockItemName.localeCompare(b.stockItemName);
  });

  return {
    counts: { total, available, lowStock, outOfStock },
    criticalItems,
    branches: branchSummaries,
  };
}
