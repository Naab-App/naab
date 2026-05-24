import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { activeClinicQuery } from "./functions";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import { invoiceScopeFor, visitScopeFor } from "./model/authz/dentist";
import { filterAccessiblePatients } from "./model/authz/patients";
import { hasPermissionValue } from "@naab/shared/rbac";
import { now } from "./lib/time";
import {
  accumulateCashFlowPayments,
  toCashFlowResponse,
} from "./model/dashboard/cashFlow";
import {
  collectClinicPaymentsInPaidAtBounds,
  filterLiveInvoices,
  sumInvoiceOutstanding,
  sumLivePaymentFacts,
  sumScopedPayments,
} from "./model/dashboard/financial";
import {
  buildCashFlowPeriods,
  computeDayBoundsMs,
  computeMonthBoundsMs,
  type CashFlowPeriod,
} from "./model/dashboard/periods";
import {
  DEFAULT_DASHBOARD_PATIENTS_PAGE_SIZE,
  parsePageCursor,
  toDashboardPatientRow,
  type DashboardPatientRow,
} from "./model/dashboard/patients";
import { getStockOverviewForClinic } from "./model/dashboard/stock";
import {
  hydrateTodayVisit,
  type TodayVisitRow,
} from "./model/dashboard/todayVisits";
import {
  financialAggregatesReady,
  getFinancialCounter,
  listDentistPaymentFactsInPaidAtRange,
  listPaymentFactsInPaidAtRange,
} from "./model/financialAggregates";
import { matchesPatientActivity } from "@naab/shared/patient-activity";
import { patientActivityFilterValidator } from "./model/patientActivity";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";

const MAX_POPULAR_TREATMENTS = 10;
const POPULAR_TREATMENT_VISIT_STATUSES = ["scheduled", "completed"] as const;

const cashFlowPeriodValidator = v.union(
  v.literal("weekly"),
  v.literal("monthly"),
);

type PopularTreatmentRow = { title: string; count: number };

const EMPTY_POPULAR_TREATMENTS: PopularTreatmentRow[] = [];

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
      const liveInvoices = filterLiveInvoices(
        await ctx.db
          .query("invoices")
          .withIndex("by_dentist", (q) => q.eq("dentistId", dentistId))
          .collect(),
      );
      const outstanding = sumInvoiceOutstanding(
        liveInvoices,
        commissionFraction,
      );
      outstandingTotal = outstanding.total;
      outstandingCount = outstanding.count;
      const revenue = sumScopedPayments(
        await collectClinicPaymentsInPaidAtBounds(ctx, null, null),
        new Set(liveInvoices.map((invoice) => invoice._id)),
        commissionFraction,
      );
      revenueTotal = revenue.total;
      paymentsCount = revenue.count;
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
    const emptyPeriod = { start: periodStart, end: periodEnd };

    if (scope === "none") {
      return {
        totalSales: 0,
        totalPayments: 0,
        totalUnpaid: 0,
        period: emptyPeriod,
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
        period: emptyPeriod,
      };
    }

    if (scope === "all") {
      const liveInvoices = filterLiveInvoices(
        await ctx.db
          .query("invoices")
          .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
          .collect(),
      );
      const rangePayments = sumScopedPayments(
        await collectClinicPaymentsInPaidAtBounds(ctx, startMs, endMs),
        new Set(liveInvoices.map((invoice) => invoice._id)),
      );

      return {
        totalSales: rangePayments.total,
        totalPayments: rangePayments.count,
        totalUnpaid: sumInvoiceOutstanding(liveInvoices).total,
        period: emptyPeriod,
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
        period: emptyPeriod,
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
        period: emptyPeriod,
      };
    }

    const liveInvoices = filterLiveInvoices(
      await ctx.db
        .query("invoices")
        .withIndex("by_dentist", (q) => q.eq("dentistId", dentistId))
        .collect(),
    );
    const rangePayments = sumScopedPayments(
      await collectClinicPaymentsInPaidAtBounds(ctx, startMs, endMs),
      new Set(liveInvoices.map((invoice) => invoice._id)),
      commissionFraction,
    );

    return {
      totalSales: rangePayments.total,
      totalPayments: rangePayments.count,
      totalUnpaid: sumInvoiceOutstanding(liveInvoices, commissionFraction).total,
      period: emptyPeriod,
    };
  },
});

export const getPopularTreatments = activeClinicQuery({
  args: {},
  handler: async (ctx) => {
    if (!hasPermissionValue(ctx.permissions, PERMISSIONS.DASHBOARD_READ)) {
      return { data: EMPTY_POPULAR_TREATMENTS };
    }

    const dentistId = ctx.dentistId;
    if (dentistId === null || visitScopeFor(ctx) === "none") {
      return { data: EMPTY_POPULAR_TREATMENTS };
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
      return { data: EMPTY_POPULAR_TREATMENTS };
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
      return { data: EMPTY_POPULAR_TREATMENTS };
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
      return toCashFlowResponse(periods, new Map());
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
      return toCashFlowResponse(
        periods,
        accumulateCashFlowPayments(periods, rangeFacts, commissionFraction),
      );
    }

    const invoiceIds = new Set(
      filterLiveInvoices(
        await ctx.db
          .query("invoices")
          .withIndex("by_dentist", (q) => q.eq("dentistId", dentistId))
          .collect(),
      ).map((invoice) => invoice._id),
    );
    const rangePayments = (
      await collectClinicPaymentsInPaidAtBounds(ctx, rangeStart, rangeEnd)
    ).filter((payment) => invoiceIds.has(payment.invoiceId));

    return toCashFlowResponse(
      periods,
      accumulateCashFlowPayments(periods, rangePayments, commissionFraction),
    );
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

    return Promise.all(
      todayVisits.map((visit) => hydrateTodayVisit(ctx, visit)),
    );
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
        !matchesPatientActivity({
          visitCount: patient.visitCount,
          lastVisitAt: patient.lastVisitAt,
          activityFilter: args.activityFilter,
          referenceTimestamp,
        })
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
