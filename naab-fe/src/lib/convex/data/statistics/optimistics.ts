import { api as convexApi } from '@/lib/convex/api';
import type { ClinicFinancialSummaryResponse } from '@/lib/convex/data/clinic/types';
import type {
  DashboardCashFlowResponse,
  DashboardKpiStatsResponse,
  DashboardPatientRow,
  DashboardPopularTreatmentsResponse
} from '@/lib/convex/data/dashboard/types';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import type { DentistResponse } from '@/lib/convex/data/dentists/types';
import type { FamilyResponse } from '@/lib/convex/data/families/types';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import type {
  InvoiceListItem,
  InvoiceListResponse,
  InvoiceResponse
} from '@/lib/convex/data/invoices/types';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import type {
  PatientListResponse,
  PatientResponse,
  PatientSummaryListResponse
} from '@/lib/convex/data/patients/types';
import type { SalesStatsResponse } from '@/lib/convex/data/sales-stats/types';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import type { StaffContextResponse } from '@/lib/convex/data/staff/types';
import type { TreasurySummaryResponse } from '@/lib/convex/data/treasury/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import {
  type QueryCacheSnapshot,
  getConvexQueryArgs,
  invalidateConvexQueriesForFunctionNames,
  isConvexQueryKeyForFunctionName,
  isRecord,
  restoreQueryCacheSnapshots,
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots
} from '@/lib/convex/optimistics';
import {
  type CashFlowPeriod,
  type DentistScopedAccess,
  type ScopedAccessInput,
  adjustOutstandingCount,
  applyCommissionShare,
  buildCashFlowPeriods,
  computeMonthBoundsMs,
  computeOutstandingGross,
  computeOutstandingShare,
  formatMoneyAmount,
  getCommissionFraction,
  invoiceScopeFor,
  isTimestampInRange,
  parseMoneyAmount,
  parseOptionalDateRangeMs,
  pickCashFlowBucket,
  shouldAffectViewerStats,
  visitScopeFor
} from '@naab/shared/financial-stats';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

// ---------------------------------------------------------------------------
// Query name constants
// ---------------------------------------------------------------------------

const KPI_STATS_QUERY_NAME = getFunctionName(convexApi.dashboard.getKpiStats);
const SALES_STATS_QUERY_NAME = getFunctionName(
  convexApi.dashboard.getSalesStats
);
const CASH_FLOW_QUERY_NAME = getFunctionName(convexApi.dashboard.getCashFlow);
const POPULAR_TREATMENTS_QUERY_NAME = getFunctionName(
  convexApi.dashboard.getPopularTreatments
);
const LIST_PATIENTS_QUERY_NAME = getFunctionName(
  convexApi.dashboard.listPatients
);
const TREASURY_SUMMARY_QUERY_NAME = getFunctionName(
  convexApi.treasury.getSummary
);
const CLINIC_FINANCIAL_SUMMARY_QUERY_NAME = getFunctionName(
  convexApi.clinicOverview.getFinancialSummary
);
const CLINIC_DENTIST_INFO_QUERY_NAME = getFunctionName(
  convexApi.clinicOverview.getDentistInformation
);
const CLINIC_EXPENSES_QUERY_NAME = getFunctionName(
  convexApi.clinicOverview.listFinancialExpenses
);
const INVOICE_LIST_QUERY_NAME = getFunctionName(
  convexApi.invoices.listDetailedPage
);
const DENTIST_LIST_QUERY_NAME = getFunctionName(convexApi.dentists.list);
const FAMILIES_GET_QUERY_NAME = getFunctionName(convexApi.families.get);
const PATIENT_LIST_QUERY_NAME = getFunctionName(convexApi.patients.list);
const PATIENT_SUMMARY_QUERY_NAME = getFunctionName(
  convexApi.patients.getSummary
);

const PATIENT_FINANCIAL_QUERY_NAMES = new Set([
  PATIENT_LIST_QUERY_NAME,
  PATIENT_SUMMARY_QUERY_NAME
]);

export const STAT_QUERY_FUNCTION_NAMES: ReadonlySet<string> = new Set([
  KPI_STATS_QUERY_NAME,
  SALES_STATS_QUERY_NAME,
  CASH_FLOW_QUERY_NAME,
  POPULAR_TREATMENTS_QUERY_NAME,
  LIST_PATIENTS_QUERY_NAME,
  TREASURY_SUMMARY_QUERY_NAME,
  CLINIC_FINANCIAL_SUMMARY_QUERY_NAME,
  CLINIC_DENTIST_INFO_QUERY_NAME,
  CLINIC_EXPENSES_QUERY_NAME,
  FAMILIES_GET_QUERY_NAME
]);

// ---------------------------------------------------------------------------
// Impact types
// ---------------------------------------------------------------------------

export interface BillingPaymentAddImpact {
  kind: 'billing-payment-add';
  resourceDentistId: string;
  amount: number;
  receivedAtMs: number;
  commissionRate: number | null;
}

export interface BillingPaymentDeltaImpact {
  kind: 'billing-payment-delta';
  resourceDentistId: string;
  amountDelta: number;
  receivedAtMs: number;
  previousReceivedAtMs?: number;
  commissionRate: number | null;
  paymentsCountDelta: number;
}

export interface BillingOutstandingChangeImpact {
  kind: 'billing-outstanding-change';
  resourceDentistId: string;
  previousTotalAmount: number;
  previousPaidAmount: number;
  nextTotalAmount: number;
  nextPaidAmount: number;
  commissionRate: number | null;
}

export interface PatientFinancialImpact {
  kind: 'patient-financial';
  patientId: string;
  familyId: string | null;
  deltaInvoiced: number;
  deltaPaid: number;
  deltaUnpaid: number;
  deltaBalance?: number;
}

export interface PopularTreatmentImpact {
  kind: 'popular-treatment';
  resourceDentistId: string;
  treatmentTitle: string;
  countDelta: number;
}

export interface DashboardPatientCreateImpact {
  kind: 'dashboard-patient-create';
  patient: DashboardPatientRow;
}

export interface FamilyFinancialImpact {
  kind: 'family-financial';
  familyId: string;
  deltaInvoiced: number;
  deltaPaid: number;
  deltaUnpaid: number;
  memberCountDelta?: number;
  memberPatientId?: string;
  memberDeltaInvoiced?: number;
  memberDeltaPaid?: number;
  memberDeltaUnpaid?: number;
  memberDeltaBalance?: number;
}

export interface ExpenseImpact {
  kind: 'expense';
  amount: number;
  expenseAtMs: number;
}

export interface VisitMyPatientImpact {
  kind: 'visit-my-patient';
  resourceDentistId: string;
  patientId: string;
  countDelta: number;
}

export type StatImpact =
  | BillingPaymentAddImpact
  | BillingPaymentDeltaImpact
  | BillingOutstandingChangeImpact
  | PatientFinancialImpact
  | PopularTreatmentImpact
  | DashboardPatientCreateImpact
  | FamilyFinancialImpact
  | ExpenseImpact
  | VisitMyPatientImpact;

export interface StatOptimisticSnapshot {
  rollback: () => void;
  skippedQueryNames: ReadonlySet<string>;
}

type TreasurySummaryShape =
  | TreasurySummaryResponse
  | ClinicFinancialSummaryResponse;

type ClinicDentistInformationResponse = {
  byDentist: Array<{
    dentistId: string;
    dentistName: string;
    commissionRate: number;
    totalEarnings: string;
    procedureCount: number;
  }>;
};

interface ViewerScopes {
  context: StaffContextResponse;
  scopedAccess: ScopedAccessInput;
  invoiceScope: DentistScopedAccess;
  visitScope: DentistScopedAccess;
  viewerDentistId: string | null;
}

interface PatchContext {
  queryClient: QueryClient;
  snapshots: QueryCacheSnapshot[];
  skippedQueryNames: Set<string>;
  viewer: ViewerScopes;
}

interface TreasuryPaymentDeltas {
  totalRevenue: number;
  clinicRevenue: number;
  dentistPayouts: number;
}

interface DashboardPatientsListResponse {
  page: DashboardPatientRow[];
  isDone: boolean;
  continueCursor: string;
  totalCount: number;
}

const MAX_POPULAR_TREATMENTS = 10;

// ---------------------------------------------------------------------------
// Viewer & scope helpers
// ---------------------------------------------------------------------------

function getCachedViewerContext(
  queryClient: QueryClient
): StaffContextResponse | null {
  return (
    queryClient.getQueryData<StaffContextResponse>(
      staffQueries.context(undefined, true).queryKey
    ) ?? null
  );
}

function toScopedAccessInput(context: StaffContextResponse): ScopedAccessInput {
  return {
    permissions: new Set(context.permissions),
    dentistId: context.dentistId,
    isOwner: context.isOwner
  };
}

function buildViewerScopes(context: StaffContextResponse): ViewerScopes {
  const scopedAccess = toScopedAccessInput(context);

  return {
    context,
    scopedAccess,
    invoiceScope: invoiceScopeFor(scopedAccess),
    visitScope: visitScopeFor(scopedAccess),
    viewerDentistId: context.dentistId
  };
}

function markQuerySkipped(
  skippedQueryNames: Set<string>,
  queryName: string
): void {
  skippedQueryNames.add(queryName);
}

function notePatchResult(
  skippedQueryNames: Set<string>,
  queryName: string,
  hadCachedQueries: boolean,
  patchedCount: number
): void {
  if (hadCachedQueries && patchedCount === 0) {
    markQuerySkipped(skippedQueryNames, queryName);
  }
}

function hasNonEmptyString(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasSearchOrFilter(args: Record<string, unknown> | null): boolean {
  if (!args) {
    return false;
  }

  return hasNonEmptyString(args.search) || hasNonEmptyString(args.filter);
}

function isEmptyRecordArgs(args: Record<string, unknown> | null): boolean {
  if (!args) {
    return true;
  }

  return Object.values(args).every(
    (value) => value === undefined || value === null
  );
}

function getNumericArg(args: Record<string, unknown> | null, key: string) {
  const value = args?.[key];

  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function getOptionalNumericArg(
  args: Record<string, unknown> | null,
  key: string
) {
  const value = args?.[key];

  if (value === undefined || value === null) {
    return null;
  }

  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function canPatchTreasurySummaryArgs(
  args: Record<string, unknown> | null,
  eventMs: number
): boolean {
  if (hasSearchOrFilter(args)) {
    return false;
  }

  const { startMs, endMs } = parseOptionalDateRangeMs(
    typeof args?.startDate === 'string' ? args.startDate : undefined,
    typeof args?.endDate === 'string' ? args.endDate : undefined
  );

  return isTimestampInRange(eventMs, startMs, endMs);
}

function canPatchSalesStatsArgs(
  args: Record<string, unknown> | null,
  receivedAtMs: number
): boolean {
  const referenceTimestamp = getNumericArg(args, 'referenceTimestamp');
  if (referenceTimestamp === null) {
    return false;
  }

  const timezoneOffsetMinutes =
    getOptionalNumericArg(args, 'timezoneOffsetMinutes') ?? undefined;
  const bounds = computeMonthBoundsMs(
    referenceTimestamp,
    timezoneOffsetMinutes
  );

  return receivedAtMs >= bounds.startMs && receivedAtMs <= bounds.endMs;
}

function canPatchCashFlowArgs(
  args: Record<string, unknown> | null,
  receivedAtMs: number
): boolean {
  const referenceTimestamp = getNumericArg(args, 'referenceTimestamp');
  if (referenceTimestamp === null) {
    return false;
  }

  const period =
    args?.period === 'monthly' || args?.period === 'weekly'
      ? (args.period as CashFlowPeriod)
      : 'weekly';
  const periods = buildCashFlowPeriods(period, referenceTimestamp);

  return pickCashFlowBucket(periods, receivedAtMs) !== null;
}

function canPatchDashboardListPatientsArgs(
  args: Record<string, unknown> | null
): boolean {
  if (!args) {
    return true;
  }

  const cursor = args.cursor;
  if (cursor !== undefined && cursor !== null && cursor !== '') {
    return false;
  }

  if (hasNonEmptyString(args.search)) {
    return false;
  }

  if (args.activityFilter !== undefined && args.activityFilter !== null) {
    return false;
  }

  return true;
}

function paymentAffectsViewerInvoices(
  viewer: ViewerScopes,
  resourceDentistId: string
): boolean {
  return shouldAffectViewerStats(
    viewer.viewerDentistId,
    resourceDentistId,
    viewer.invoiceScope
  );
}

function paymentShareForInvoiceScopedStats(
  grossAmount: number,
  viewer: ViewerScopes,
  resourceDentistId: string,
  commissionRate: number | null
): number {
  if (!paymentAffectsViewerInvoices(viewer, resourceDentistId)) {
    return 0;
  }

  if (viewer.invoiceScope === 'all') {
    return grossAmount;
  }

  return applyCommissionShare(
    grossAmount,
    getCommissionFraction(commissionRate)
  );
}

function outstandingShareForInvoiceScopedStats(
  totalAmount: number,
  paidAmount: number,
  viewer: ViewerScopes,
  resourceDentistId: string,
  commissionRate: number | null
): number {
  if (!paymentAffectsViewerInvoices(viewer, resourceDentistId)) {
    return 0;
  }

  if (viewer.invoiceScope === 'all') {
    return computeOutstandingGross(totalAmount, paidAmount);
  }

  return computeOutstandingShare(
    totalAmount,
    paidAmount,
    getCommissionFraction(commissionRate)
  ).share;
}

function outstandingCountStateForInvoiceScopedStats(
  totalAmount: number,
  paidAmount: number,
  viewer: ViewerScopes,
  resourceDentistId: string,
  commissionRate: number | null
): boolean {
  if (!paymentAffectsViewerInvoices(viewer, resourceDentistId)) {
    return false;
  }

  if (viewer.invoiceScope === 'all') {
    return computeOutstandingGross(totalAmount, paidAmount) > 0;
  }

  return computeOutstandingShare(
    totalAmount,
    paidAmount,
    getCommissionFraction(commissionRate)
  ).countsTowardOutstanding;
}

function computeTreasuryPaymentDeltas(
  amount: number,
  commissionRate: number | null
): TreasuryPaymentDeltas {
  const dentistShare = applyCommissionShare(
    amount,
    getCommissionFraction(commissionRate)
  );

  return {
    totalRevenue: amount,
    clinicRevenue: amount - dentistShare,
    dentistPayouts: dentistShare
  };
}

function patchMoneyStringField(current: string, delta: number): string {
  return formatMoneyAmount(parseMoneyAmount(current) + delta);
}

function patchTreasurySummaryMoneyFields<T extends TreasurySummaryShape>(
  summary: T,
  paymentDeltas: TreasuryPaymentDeltas,
  expenseDelta = 0
): T {
  const totalExpenses = parseMoneyAmount(summary.totalExpenses) + expenseDelta;
  const clinicRevenue =
    parseMoneyAmount(summary.clinicRevenue) + paymentDeltas.clinicRevenue;

  return {
    ...summary,
    totalRevenue: patchMoneyStringField(
      summary.totalRevenue,
      paymentDeltas.totalRevenue
    ),
    clinicRevenue: patchMoneyStringField(
      summary.clinicRevenue,
      paymentDeltas.clinicRevenue
    ),
    dentistPayouts: patchMoneyStringField(
      summary.dentistPayouts,
      paymentDeltas.dentistPayouts
    ),
    totalExpenses: formatMoneyAmount(totalExpenses),
    netClinicRevenue: formatMoneyAmount(clinicRevenue - totalExpenses)
  };
}

function patchCashFlowBucketAmount(
  response: DashboardCashFlowResponse,
  receivedAtMs: number,
  args: Record<string, unknown> | null,
  amountDelta: number
): DashboardCashFlowResponse {
  const referenceTimestamp = getNumericArg(args, 'referenceTimestamp');
  if (referenceTimestamp === null || amountDelta === 0) {
    return response;
  }

  const period =
    args?.period === 'monthly' || args?.period === 'weekly'
      ? (args.period as CashFlowPeriod)
      : 'weekly';
  const bucket = pickCashFlowBucket(
    buildCashFlowPeriods(period, referenceTimestamp),
    receivedAtMs
  );
  if (!bucket) {
    return response;
  }

  let didChange = false;
  const data = response.data.map((entry) => {
    if (entry.periodStart !== bucket.periodStart) {
      return entry;
    }

    didChange = true;

    return {
      ...entry,
      amount: entry.amount + amountDelta
    };
  });

  if (!didChange) {
    return response;
  }

  return {
    ...response,
    data,
    total: response.total + amountDelta
  };
}

function patchPopularTreatments(
  response: DashboardPopularTreatmentsResponse,
  treatmentTitle: string,
  countDelta: number
): DashboardPopularTreatmentsResponse {
  if (countDelta === 0) {
    return response;
  }

  const normalizedTitle = treatmentTitle.trim();
  if (!normalizedTitle) {
    return response;
  }

  const countsByTitle = new Map<string, number>();
  for (const item of response.data) {
    countsByTitle.set(item.title, item.count);
  }

  const nextCount = Math.max(
    0,
    (countsByTitle.get(normalizedTitle) ?? 0) + countDelta
  );
  if (nextCount === 0) {
    countsByTitle.delete(normalizedTitle);
  } else {
    countsByTitle.set(normalizedTitle, nextCount);
  }

  const data = Array.from(countsByTitle.entries())
    .map(([title, count]) => ({ title, count }))
    .sort((left, right) =>
      right.count !== left.count
        ? right.count - left.count
        : left.title.localeCompare(right.title)
    )
    .slice(0, MAX_POPULAR_TREATMENTS);

  return { data };
}

function patchPatientFinancialRecord<
  T extends {
    id: string;
    totalInvoiced?: number;
    totalPaid?: number;
    totalUnpaid?: number;
    balance?: number;
    availableBalance?: number;
  }
>(record: T, impact: PatientFinancialImpact): T {
  if (record.id !== impact.patientId) {
    return record;
  }

  const balanceDelta = impact.deltaBalance ?? 0;

  return {
    ...record,
    totalInvoiced: (record.totalInvoiced ?? 0) + impact.deltaInvoiced,
    totalPaid: (record.totalPaid ?? 0) + impact.deltaPaid,
    totalUnpaid: (record.totalUnpaid ?? 0) + impact.deltaUnpaid,
    ...(impact.deltaBalance !== undefined
      ? {
          balance: (record.balance ?? 0) + balanceDelta,
          availableBalance: Math.max(
            (record.availableBalance ?? 0) + balanceDelta,
            0
          )
        }
      : {})
  };
}

function patchFamilyDetailFinancials(
  family: FamilyResponse,
  impact: FamilyFinancialImpact
): FamilyResponse {
  const stats = family.stats;
  const nextStats = {
    ...stats,
    memberCount: Math.max(
      0,
      stats.memberCount + (impact.memberCountDelta ?? 0)
    ),
    totalInvoiced: stats.totalInvoiced + impact.deltaInvoiced,
    totalPaid: stats.totalPaid + impact.deltaPaid,
    totalUnpaid: stats.totalUnpaid + impact.deltaUnpaid
  };

  let members = family.members;
  if (impact.memberPatientId) {
    members = family.members.map((member) => {
      if (member.id !== impact.memberPatientId) {
        return member;
      }

      return {
        ...member,
        totalInvoiced: member.totalInvoiced + (impact.memberDeltaInvoiced ?? 0),
        totalPaid: member.totalPaid + (impact.memberDeltaPaid ?? 0),
        totalUnpaid: member.totalUnpaid + (impact.memberDeltaUnpaid ?? 0),
        ...(impact.memberDeltaBalance !== undefined
          ? {
              balance: member.balance + impact.memberDeltaBalance,
              availableBalance: Math.max(
                member.availableBalance + impact.memberDeltaBalance,
                0
              )
            }
          : {})
      };
    });
  }

  return {
    ...family,
    memberCount: nextStats.memberCount,
    members,
    stats: nextStats
  };
}

function upsertDashboardPatientRow(
  response: DashboardPatientsListResponse,
  patient: DashboardPatientRow
): DashboardPatientsListResponse {
  if (response.page.some((row) => row.id === patient.id)) {
    return response;
  }

  return {
    ...response,
    page: [patient, ...response.page],
    totalCount: response.totalCount + 1
  };
}

function countCachedQueriesForNames(
  queryClient: QueryClient,
  queryNames: ReadonlySet<string>
): Map<string, number> {
  const counts = new Map<string, number>();

  for (const query of queryClient.getQueryCache().findAll({
    predicate: (entry) =>
      typeof entry.queryKey[1] === 'string' && queryNames.has(entry.queryKey[1])
  })) {
    const queryName =
      typeof query.queryKey[1] === 'string' ? query.queryKey[1] : '';
    counts.set(queryName, (counts.get(queryName) ?? 0) + 1);
  }

  return counts;
}

function countPatchedQueriesForNames(
  snapshots: QueryCacheSnapshot[],
  beforeCount: number
): number {
  return Math.max(0, snapshots.length - beforeCount);
}

function patchMatchingQueries<TData>(
  patchContext: PatchContext,
  queryNames: ReadonlySet<string>,
  predicate: (
    args: Record<string, unknown> | null,
    queryName: string
  ) => boolean,
  updater: (
    previous: TData | undefined,
    args: Record<string, unknown> | null,
    queryName: string
  ) => TData | undefined
): void {
  const cachedCounts = countCachedQueriesForNames(
    patchContext.queryClient,
    queryNames
  );

  for (const queryName of queryNames) {
    const snapshotCountBefore = patchContext.snapshots.length;

    updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<TData>(
      patchContext.queryClient,
      patchContext.snapshots,
      new Set([queryName]),
      (previous, args, _queryKey, name) => {
        if (!predicate(args, name)) {
          return previous;
        }

        return updater(previous, args, name);
      }
    );

    notePatchResult(
      patchContext.skippedQueryNames,
      queryName,
      (cachedCounts.get(queryName) ?? 0) > 0,
      countPatchedQueriesForNames(patchContext.snapshots, snapshotCountBefore)
    );
  }
}

// ---------------------------------------------------------------------------
// Impact application
// ---------------------------------------------------------------------------

function applyBillingPaymentAddImpact(
  patchContext: PatchContext,
  impact: BillingPaymentAddImpact
): void {
  const { viewer } = patchContext;
  const kpiShare =
    viewer.viewerDentistId !== null &&
    viewer.invoiceScope !== 'none' &&
    impact.resourceDentistId === viewer.viewerDentistId
      ? applyCommissionShare(
          impact.amount,
          getCommissionFraction(impact.commissionRate)
        )
      : 0;
  const salesShare = paymentShareForInvoiceScopedStats(
    impact.amount,
    viewer,
    impact.resourceDentistId,
    impact.commissionRate
  );
  const cashFlowShare =
    viewer.viewerDentistId !== null &&
    viewer.invoiceScope !== 'none' &&
    impact.resourceDentistId === viewer.viewerDentistId
      ? applyCommissionShare(
          impact.amount,
          getCommissionFraction(impact.commissionRate)
        )
      : 0;
  const treasuryDeltas = computeTreasuryPaymentDeltas(
    impact.amount,
    impact.commissionRate
  );

  if (viewer.invoiceScope === 'none' || viewer.viewerDentistId === null) {
    markQuerySkipped(patchContext.skippedQueryNames, KPI_STATS_QUERY_NAME);
    markQuerySkipped(patchContext.skippedQueryNames, SALES_STATS_QUERY_NAME);
    markQuerySkipped(patchContext.skippedQueryNames, CASH_FLOW_QUERY_NAME);
  }

  patchMatchingQueries<DashboardKpiStatsResponse>(
    patchContext,
    new Set([KPI_STATS_QUERY_NAME]),
    (args) => isEmptyRecordArgs(args),
    (previous) => {
      if (
        !previous ||
        viewer.invoiceScope === 'none' ||
        viewer.viewerDentistId === null ||
        impact.resourceDentistId !== viewer.viewerDentistId ||
        kpiShare === 0
      ) {
        return previous;
      }

      return {
        ...previous,
        revenue: {
          total: previous.revenue.total + kpiShare,
          paymentsCount: previous.revenue.paymentsCount + 1
        }
      };
    }
  );

  patchMatchingQueries<SalesStatsResponse>(
    patchContext,
    new Set([SALES_STATS_QUERY_NAME]),
    (args) => canPatchSalesStatsArgs(args, impact.receivedAtMs),
    (previous) => {
      if (!previous || salesShare === 0) {
        return previous;
      }

      return {
        ...previous,
        totalSales: previous.totalSales + salesShare,
        totalPayments: previous.totalPayments + 1
      };
    }
  );

  patchMatchingQueries<DashboardCashFlowResponse>(
    patchContext,
    new Set([CASH_FLOW_QUERY_NAME]),
    (args) => canPatchCashFlowArgs(args, impact.receivedAtMs),
    (previous, args) =>
      previous && cashFlowShare !== 0
        ? patchCashFlowBucketAmount(
            previous,
            impact.receivedAtMs,
            args,
            cashFlowShare
          )
        : previous
  );

  patchMatchingQueries<TreasurySummaryShape>(
    patchContext,
    new Set([TREASURY_SUMMARY_QUERY_NAME, CLINIC_FINANCIAL_SUMMARY_QUERY_NAME]),
    (args) => canPatchTreasurySummaryArgs(args, impact.receivedAtMs),
    (previous) =>
      previous
        ? patchTreasurySummaryMoneyFields(previous, treasuryDeltas)
        : previous
  );

  patchMatchingQueries<ClinicDentistInformationResponse>(
    patchContext,
    new Set([CLINIC_DENTIST_INFO_QUERY_NAME]),
    (args) => canPatchTreasurySummaryArgs(args, impact.receivedAtMs),
    (previous) => {
      if (!previous) {
        return previous;
      }

      const dentistShare = applyCommissionShare(
        impact.amount,
        getCommissionFraction(impact.commissionRate)
      );
      if (dentistShare === 0) {
        return previous;
      }

      let didChange = false;
      const byDentist = previous.byDentist.map((row) => {
        if (row.dentistId !== impact.resourceDentistId) {
          return row;
        }

        didChange = true;

        return {
          ...row,
          totalEarnings: patchMoneyStringField(row.totalEarnings, dentistShare)
        };
      });

      return didChange ? { ...previous, byDentist } : previous;
    }
  );
}

function applyBillingPaymentDeltaImpact(
  patchContext: PatchContext,
  impact: BillingPaymentDeltaImpact
): void {
  const { viewer } = patchContext;
  const kpiShare =
    viewer.viewerDentistId !== null &&
    viewer.invoiceScope !== 'none' &&
    impact.resourceDentistId === viewer.viewerDentistId
      ? applyCommissionShare(
          impact.amountDelta,
          getCommissionFraction(impact.commissionRate)
        )
      : 0;
  const salesShare = paymentShareForInvoiceScopedStats(
    impact.amountDelta,
    viewer,
    impact.resourceDentistId,
    impact.commissionRate
  );
  const cashFlowShare =
    viewer.viewerDentistId !== null &&
    viewer.invoiceScope !== 'none' &&
    impact.resourceDentistId === viewer.viewerDentistId
      ? applyCommissionShare(
          impact.amountDelta,
          getCommissionFraction(impact.commissionRate)
        )
      : 0;
  const treasuryDeltas = computeTreasuryPaymentDeltas(
    impact.amountDelta,
    impact.commissionRate
  );

  patchMatchingQueries<DashboardKpiStatsResponse>(
    patchContext,
    new Set([KPI_STATS_QUERY_NAME]),
    (args) => isEmptyRecordArgs(args),
    (previous) => {
      if (
        !previous ||
        viewer.invoiceScope === 'none' ||
        viewer.viewerDentistId === null ||
        impact.resourceDentistId !== viewer.viewerDentistId ||
        (kpiShare === 0 && impact.paymentsCountDelta === 0)
      ) {
        return previous;
      }

      return {
        ...previous,
        revenue: {
          total: previous.revenue.total + kpiShare,
          paymentsCount: Math.max(
            0,
            previous.revenue.paymentsCount + impact.paymentsCountDelta
          )
        }
      };
    }
  );

  patchMatchingQueries<SalesStatsResponse>(
    patchContext,
    new Set([SALES_STATS_QUERY_NAME]),
    (args) => canPatchSalesStatsArgs(args, impact.receivedAtMs),
    (previous) => {
      if (!previous || (salesShare === 0 && impact.paymentsCountDelta === 0)) {
        return previous;
      }

      return {
        ...previous,
        totalSales: previous.totalSales + salesShare,
        totalPayments: Math.max(
          0,
          previous.totalPayments + impact.paymentsCountDelta
        )
      };
    }
  );

  patchMatchingQueries<DashboardCashFlowResponse>(
    patchContext,
    new Set([CASH_FLOW_QUERY_NAME]),
    (args) => canPatchCashFlowArgs(args, impact.receivedAtMs),
    (previous, args) => {
      if (!previous || cashFlowShare === 0) {
        return previous;
      }

      let next = patchCashFlowBucketAmount(
        previous,
        impact.receivedAtMs,
        args,
        cashFlowShare
      );

      if (
        impact.previousReceivedAtMs !== undefined &&
        impact.previousReceivedAtMs !== impact.receivedAtMs &&
        canPatchCashFlowArgs(args, impact.previousReceivedAtMs)
      ) {
        next = patchCashFlowBucketAmount(
          next,
          impact.previousReceivedAtMs,
          args,
          -cashFlowShare
        );
      }

      return next;
    }
  );

  patchMatchingQueries<TreasurySummaryShape>(
    patchContext,
    new Set([TREASURY_SUMMARY_QUERY_NAME, CLINIC_FINANCIAL_SUMMARY_QUERY_NAME]),
    (args) => {
      if (!canPatchTreasurySummaryArgs(args, impact.receivedAtMs)) {
        return false;
      }

      if (
        impact.previousReceivedAtMs !== undefined &&
        impact.previousReceivedAtMs !== impact.receivedAtMs &&
        !canPatchTreasurySummaryArgs(args, impact.previousReceivedAtMs)
      ) {
        return false;
      }

      return true;
    },
    (previous, args) => {
      if (!previous || impact.amountDelta === 0) {
        return previous;
      }

      let next = patchTreasurySummaryMoneyFields(previous, treasuryDeltas);

      if (
        impact.previousReceivedAtMs !== undefined &&
        impact.previousReceivedAtMs !== impact.receivedAtMs &&
        canPatchTreasurySummaryArgs(args, impact.previousReceivedAtMs)
      ) {
        next = patchTreasurySummaryMoneyFields(
          next,
          computeTreasuryPaymentDeltas(
            -impact.amountDelta,
            impact.commissionRate
          )
        );
      }

      return next;
    }
  );

  patchMatchingQueries<ClinicDentistInformationResponse>(
    patchContext,
    new Set([CLINIC_DENTIST_INFO_QUERY_NAME]),
    (args) => canPatchTreasurySummaryArgs(args, impact.receivedAtMs),
    (previous) => {
      if (!previous || impact.amountDelta === 0) {
        return previous;
      }

      const dentistShare = applyCommissionShare(
        impact.amountDelta,
        getCommissionFraction(impact.commissionRate)
      );
      if (dentistShare === 0) {
        return previous;
      }

      let didChange = false;
      const byDentist = previous.byDentist.map((row) => {
        if (row.dentistId !== impact.resourceDentistId) {
          return row;
        }

        didChange = true;

        return {
          ...row,
          totalEarnings: patchMoneyStringField(row.totalEarnings, dentistShare)
        };
      });

      return didChange ? { ...previous, byDentist } : previous;
    }
  );
}

function applyBillingOutstandingChangeImpact(
  patchContext: PatchContext,
  impact: BillingOutstandingChangeImpact
): void {
  const { viewer } = patchContext;
  const previousOutstandingShare = outstandingShareForInvoiceScopedStats(
    impact.previousTotalAmount,
    impact.previousPaidAmount,
    viewer,
    impact.resourceDentistId,
    impact.commissionRate
  );
  const nextOutstandingShare = outstandingShareForInvoiceScopedStats(
    impact.nextTotalAmount,
    impact.nextPaidAmount,
    viewer,
    impact.resourceDentistId,
    impact.commissionRate
  );
  const outstandingDelta = nextOutstandingShare - previousOutstandingShare;
  const invoicedDelta = impact.nextTotalAmount - impact.previousTotalAmount;
  const salesShare = paymentShareForInvoiceScopedStats(
    invoicedDelta,
    viewer,
    impact.resourceDentistId,
    impact.commissionRate
  );
  patchMatchingQueries<DashboardKpiStatsResponse>(
    patchContext,
    new Set([KPI_STATS_QUERY_NAME]),
    (args) => isEmptyRecordArgs(args),
    (previous) => {
      if (
        !previous ||
        viewer.invoiceScope === 'none' ||
        viewer.viewerDentistId === null ||
        impact.resourceDentistId !== viewer.viewerDentistId
      ) {
        return previous;
      }

      const previousShare = computeOutstandingShare(
        impact.previousTotalAmount,
        impact.previousPaidAmount,
        getCommissionFraction(impact.commissionRate)
      ).share;
      const nextShare = computeOutstandingShare(
        impact.nextTotalAmount,
        impact.nextPaidAmount,
        getCommissionFraction(impact.commissionRate)
      ).share;
      const kpiOutstandingDelta = nextShare - previousShare;
      const hadOutstanding = outstandingCountStateForInvoiceScopedStats(
        impact.previousTotalAmount,
        impact.previousPaidAmount,
        viewer,
        impact.resourceDentistId,
        impact.commissionRate
      );
      const hasOutstanding = outstandingCountStateForInvoiceScopedStats(
        impact.nextTotalAmount,
        impact.nextPaidAmount,
        viewer,
        impact.resourceDentistId,
        impact.commissionRate
      );

      return {
        ...previous,
        outstandingInvoices: {
          total: Math.max(
            0,
            previous.outstandingInvoices.total + kpiOutstandingDelta
          ),
          count: Math.max(
            0,
            adjustOutstandingCount(
              previous.outstandingInvoices.count,
              hadOutstanding,
              hasOutstanding
            )
          )
        }
      };
    }
  );

  patchMatchingQueries<SalesStatsResponse>(
    patchContext,
    new Set([SALES_STATS_QUERY_NAME]),
    () => true,
    (previous) => {
      if (!previous || (outstandingDelta === 0 && salesShare === 0)) {
        return previous;
      }

      return {
        ...previous,
        totalSales: Math.max(0, previous.totalSales + salesShare),
        totalUnpaid: Math.max(0, previous.totalUnpaid + outstandingDelta)
      };
    }
  );
}

function applyPatientFinancialImpact(
  patchContext: PatchContext,
  impact: PatientFinancialImpact
): void {
  patchMatchingQueries<PatientListResponse | PatientSummaryListResponse>(
    patchContext,
    PATIENT_FINANCIAL_QUERY_NAMES,
    () => true,
    (previous) => {
      if (!previous || !isRecord(previous) || !Array.isArray(previous.data)) {
        return previous as PatientListResponse | PatientSummaryListResponse;
      }

      let didChange = false;
      const data = previous.data.map((item) => {
        if (!isRecord(item) || typeof item.id !== 'string') {
          return item;
        }

        if (item.id !== impact.patientId) {
          return item;
        }

        didChange = true;

        return patchPatientFinancialRecord(
          item as PatientListResponse['data'][number],
          impact
        );
      });

      return didChange ? { ...previous, data } : previous;
    }
  );

  if (impact.familyId) {
    const familyImpact: FamilyFinancialImpact = {
      kind: 'family-financial',
      familyId: impact.familyId,
      deltaInvoiced: impact.deltaInvoiced,
      deltaPaid: impact.deltaPaid,
      deltaUnpaid: impact.deltaUnpaid,
      memberPatientId: impact.patientId,
      memberDeltaInvoiced: impact.deltaInvoiced,
      memberDeltaPaid: impact.deltaPaid,
      memberDeltaUnpaid: impact.deltaUnpaid,
      memberDeltaBalance: impact.deltaBalance
    };

    patchMatchingQueries<FamilyResponse>(
      patchContext,
      new Set([FAMILIES_GET_QUERY_NAME]),
      (args) => String(args?.familyId ?? '') === impact.familyId,
      (previous) =>
        previous
          ? patchFamilyDetailFinancials(previous, familyImpact)
          : previous
    );
  }
}

function applyPopularTreatmentImpact(
  patchContext: PatchContext,
  impact: PopularTreatmentImpact
): void {
  const { viewer } = patchContext;

  if (
    viewer.visitScope === 'none' ||
    viewer.viewerDentistId === null ||
    impact.resourceDentistId !== viewer.viewerDentistId
  ) {
    markQuerySkipped(
      patchContext.skippedQueryNames,
      POPULAR_TREATMENTS_QUERY_NAME
    );

    return;
  }

  patchMatchingQueries<DashboardPopularTreatmentsResponse>(
    patchContext,
    new Set([POPULAR_TREATMENTS_QUERY_NAME]),
    (args) => isEmptyRecordArgs(args),
    (previous) =>
      previous
        ? patchPopularTreatments(
            previous,
            impact.treatmentTitle,
            impact.countDelta
          )
        : previous
  );
}

function applyDashboardPatientCreateImpact(
  patchContext: PatchContext,
  impact: DashboardPatientCreateImpact
): void {
  const { viewer } = patchContext;

  if (viewer.visitScope !== 'all') {
    markQuerySkipped(patchContext.skippedQueryNames, LIST_PATIENTS_QUERY_NAME);

    return;
  }

  patchMatchingQueries<DashboardPatientsListResponse>(
    patchContext,
    new Set([LIST_PATIENTS_QUERY_NAME]),
    (args) => canPatchDashboardListPatientsArgs(args),
    (previous) =>
      previous ? upsertDashboardPatientRow(previous, impact.patient) : previous
  );
}

function applyFamilyFinancialImpact(
  patchContext: PatchContext,
  impact: FamilyFinancialImpact
): void {
  patchMatchingQueries<FamilyResponse>(
    patchContext,
    new Set([FAMILIES_GET_QUERY_NAME]),
    (args) => String(args?.familyId ?? '') === impact.familyId,
    (previous) =>
      previous ? patchFamilyDetailFinancials(previous, impact) : previous
  );
}

function applyExpenseImpact(
  patchContext: PatchContext,
  impact: ExpenseImpact
): void {
  markQuerySkipped(patchContext.skippedQueryNames, CLINIC_EXPENSES_QUERY_NAME);

  patchMatchingQueries<TreasurySummaryShape>(
    patchContext,
    new Set([TREASURY_SUMMARY_QUERY_NAME, CLINIC_FINANCIAL_SUMMARY_QUERY_NAME]),
    (args) => canPatchTreasurySummaryArgs(args, impact.expenseAtMs),
    (previous) =>
      previous
        ? patchTreasurySummaryMoneyFields(
            previous,
            {
              totalRevenue: 0,
              clinicRevenue: 0,
              dentistPayouts: 0
            },
            impact.amount
          )
        : previous
  );

  patchMatchingQueries<DashboardCashFlowResponse>(
    patchContext,
    new Set([CASH_FLOW_QUERY_NAME]),
    (args) => canPatchCashFlowArgs(args, impact.expenseAtMs),
    (previous, args) => {
      if (!previous) {
        return previous;
      }

      const referenceTimestamp = getNumericArg(args, 'referenceTimestamp');
      if (referenceTimestamp === null) {
        return previous;
      }

      const period =
        args?.period === 'monthly' || args?.period === 'weekly'
          ? (args.period as CashFlowPeriod)
          : 'weekly';
      const bucket = pickCashFlowBucket(
        buildCashFlowPeriods(period, referenceTimestamp),
        impact.expenseAtMs
      );
      if (!bucket) {
        return previous;
      }

      let didChange = false;
      const data = previous.data.map((entry) => {
        if (entry.periodStart !== bucket.periodStart) {
          return entry;
        }

        didChange = true;

        return {
          ...entry,
          expense: entry.expense + impact.amount
        };
      });

      if (!didChange) {
        return previous;
      }

      return {
        ...previous,
        data,
        totalExpense: previous.totalExpense + impact.amount
      };
    }
  );
}

function applyVisitMyPatientImpact(
  patchContext: PatchContext,
  impact: VisitMyPatientImpact
): void {
  const { viewer } = patchContext;

  if (
    viewer.visitScope === 'none' ||
    viewer.viewerDentistId === null ||
    impact.resourceDentistId !== viewer.viewerDentistId ||
    impact.countDelta === 0
  ) {
    markQuerySkipped(patchContext.skippedQueryNames, KPI_STATS_QUERY_NAME);

    return;
  }

  patchMatchingQueries<DashboardKpiStatsResponse>(
    patchContext,
    new Set([KPI_STATS_QUERY_NAME]),
    (args) => isEmptyRecordArgs(args),
    (previous) => {
      if (!previous) {
        return previous;
      }

      return {
        ...previous,
        myPatients: {
          count: Math.max(0, previous.myPatients.count + impact.countDelta)
        }
      };
    }
  );
}

function applyImpact(patchContext: PatchContext, impact: StatImpact): void {
  switch (impact.kind) {
    case 'billing-payment-add':
      applyBillingPaymentAddImpact(patchContext, impact);
      break;
    case 'billing-payment-delta':
      applyBillingPaymentDeltaImpact(patchContext, impact);
      break;
    case 'billing-outstanding-change':
      applyBillingOutstandingChangeImpact(patchContext, impact);
      break;
    case 'patient-financial':
      applyPatientFinancialImpact(patchContext, impact);
      break;
    case 'popular-treatment':
      applyPopularTreatmentImpact(patchContext, impact);
      break;
    case 'dashboard-patient-create':
      applyDashboardPatientCreateImpact(patchContext, impact);
      break;
    case 'family-financial':
      applyFamilyFinancialImpact(patchContext, impact);
      break;
    case 'expense':
      applyExpenseImpact(patchContext, impact);
      break;
    case 'visit-my-patient':
      applyVisitMyPatientImpact(patchContext, impact);
      break;
    default: {
      const exhaustiveCheck: never = impact;
      void exhaustiveCheck;
    }
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function applyStatImpacts(
  queryClient: QueryClient,
  impacts: StatImpact[]
): StatOptimisticSnapshot {
  const snapshots: QueryCacheSnapshot[] = [];
  const skippedQueryNames = new Set<string>();
  const viewerContext = getCachedViewerContext(queryClient);

  if (!viewerContext) {
    for (const queryName of STAT_QUERY_FUNCTION_NAMES) {
      skippedQueryNames.add(queryName);
    }

    return {
      rollback: () => undefined,
      skippedQueryNames
    };
  }

  if (impacts.length === 0) {
    return {
      rollback: () => undefined,
      skippedQueryNames
    };
  }

  const patchContext: PatchContext = {
    queryClient,
    snapshots,
    skippedQueryNames,
    viewer: buildViewerScopes(viewerContext)
  };

  for (const impact of impacts) {
    applyImpact(patchContext, impact);
  }

  return {
    rollback: () => restoreQueryCacheSnapshots(queryClient, snapshots),
    skippedQueryNames
  };
}

export function invalidateStatQueriesInBackground(
  queryClient: QueryClient
): void {
  void invalidateConvexQueriesForFunctionNames(
    queryClient,
    STAT_QUERY_FUNCTION_NAMES
  );
}

export function mergeStatSnapshotIntoRollback(
  existingRollback: (() => void) | null | undefined,
  statSnapshot: StatOptimisticSnapshot
): () => void {
  return () => {
    statSnapshot.rollback();
    existingRollback?.();
  };
}

// ---------------------------------------------------------------------------
// Impact builders
// ---------------------------------------------------------------------------

export function buildBillingPaymentAddImpacts(input: {
  resourceDentistId: string;
  amount: number;
  receivedAtMs: number;
  commissionRate: number | null;
}): StatImpact[] {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return [];
  }

  return [
    {
      kind: 'billing-payment-add',
      resourceDentistId: input.resourceDentistId,
      amount: input.amount,
      receivedAtMs: input.receivedAtMs,
      commissionRate: input.commissionRate
    }
  ];
}

export function buildBillingPaymentDeltaImpacts(input: {
  resourceDentistId: string;
  amountDelta: number;
  receivedAtMs: number;
  previousReceivedAtMs?: number;
  commissionRate: number | null;
  paymentsCountDelta: number;
}): StatImpact[] {
  if (
    !Number.isFinite(input.amountDelta) ||
    (input.amountDelta === 0 && input.paymentsCountDelta === 0)
  ) {
    return [];
  }

  return [
    {
      kind: 'billing-payment-delta',
      resourceDentistId: input.resourceDentistId,
      amountDelta: input.amountDelta,
      receivedAtMs: input.receivedAtMs,
      previousReceivedAtMs: input.previousReceivedAtMs,
      commissionRate: input.commissionRate,
      paymentsCountDelta: input.paymentsCountDelta
    }
  ];
}

export function buildBillingOutstandingChangeImpacts(input: {
  resourceDentistId: string;
  previousTotalAmount: number;
  previousPaidAmount: number;
  nextTotalAmount: number;
  nextPaidAmount: number;
  commissionRate: number | null;
}): StatImpact[] {
  if (
    input.previousTotalAmount === input.nextTotalAmount &&
    input.previousPaidAmount === input.nextPaidAmount
  ) {
    return [];
  }

  return [
    {
      kind: 'billing-outstanding-change',
      resourceDentistId: input.resourceDentistId,
      previousTotalAmount: input.previousTotalAmount,
      previousPaidAmount: input.previousPaidAmount,
      nextTotalAmount: input.nextTotalAmount,
      nextPaidAmount: input.nextPaidAmount,
      commissionRate: input.commissionRate
    }
  ];
}

export function buildPatientFinancialImpacts(input: {
  patientId: string;
  familyId?: string | null;
  deltaInvoiced: number;
  deltaPaid: number;
  deltaUnpaid: number;
  deltaBalance?: number;
}): StatImpact[] {
  if (
    input.deltaInvoiced === 0 &&
    input.deltaPaid === 0 &&
    input.deltaUnpaid === 0 &&
    (input.deltaBalance === undefined || input.deltaBalance === 0)
  ) {
    return [];
  }

  return [
    {
      kind: 'patient-financial',
      patientId: input.patientId,
      familyId: input.familyId ?? null,
      deltaInvoiced: input.deltaInvoiced,
      deltaPaid: input.deltaPaid,
      deltaUnpaid: input.deltaUnpaid,
      deltaBalance: input.deltaBalance
    }
  ];
}

export function buildPopularTreatmentImpacts(input: {
  resourceDentistId: string;
  treatmentTitle: string;
  countDelta: number;
}): StatImpact[] {
  if (input.countDelta === 0 || !input.treatmentTitle.trim()) {
    return [];
  }

  return [
    {
      kind: 'popular-treatment',
      resourceDentistId: input.resourceDentistId,
      treatmentTitle: input.treatmentTitle.trim(),
      countDelta: input.countDelta
    }
  ];
}

export function buildDashboardPatientCreateImpact(
  queryClient: QueryClient,
  patient: DashboardPatientRow
): StatImpact | null {
  const hasProvableListQuery = queryClient
    .getQueryCache()
    .findAll({
      predicate: (query) =>
        isConvexQueryKeyForFunctionName(
          query.queryKey,
          LIST_PATIENTS_QUERY_NAME
        )
    })
    .some((query) =>
      canPatchDashboardListPatientsArgs(getConvexQueryArgs(query.queryKey))
    );

  if (!hasProvableListQuery) {
    return null;
  }

  return {
    kind: 'dashboard-patient-create',
    patient
  };
}

export function buildFamilyFinancialImpacts(input: {
  familyId: string;
  deltaInvoiced: number;
  deltaPaid: number;
  deltaUnpaid: number;
  memberCountDelta?: number;
  memberPatientId?: string;
  memberDeltaInvoiced?: number;
  memberDeltaPaid?: number;
  memberDeltaUnpaid?: number;
  memberDeltaBalance?: number;
}): StatImpact[] {
  if (
    input.deltaInvoiced === 0 &&
    input.deltaPaid === 0 &&
    input.deltaUnpaid === 0 &&
    (input.memberCountDelta === undefined || input.memberCountDelta === 0) &&
    input.memberPatientId === undefined
  ) {
    return [];
  }

  return [
    {
      kind: 'family-financial',
      familyId: input.familyId,
      deltaInvoiced: input.deltaInvoiced,
      deltaPaid: input.deltaPaid,
      deltaUnpaid: input.deltaUnpaid,
      memberCountDelta: input.memberCountDelta,
      memberPatientId: input.memberPatientId,
      memberDeltaInvoiced: input.memberDeltaInvoiced,
      memberDeltaPaid: input.memberDeltaPaid,
      memberDeltaUnpaid: input.memberDeltaUnpaid,
      memberDeltaBalance: input.memberDeltaBalance
    }
  ];
}

export function buildExpenseImpacts(input: {
  amount: number;
  expenseAtMs: number;
}): StatImpact[] {
  if (!Number.isFinite(input.amount) || input.amount === 0) {
    return [];
  }

  return [
    {
      kind: 'expense',
      amount: input.amount,
      expenseAtMs: input.expenseAtMs
    }
  ];
}

export function buildVisitMyPatientImpacts(input: {
  resourceDentistId: string;
  patientId: string;
  countDelta: number;
}): StatImpact[] {
  if (input.countDelta === 0) {
    return [];
  }

  return [
    {
      kind: 'visit-my-patient',
      resourceDentistId: input.resourceDentistId,
      patientId: input.patientId,
      countDelta: input.countDelta
    }
  ];
}

export type InvoiceStatSource = Pick<
  InvoiceResponse,
  | 'id'
  | 'totalAmount'
  | 'paidAmount'
  | 'payments'
  | 'patientId'
  | 'dentistId'
  | 'visit'
  | 'treatmentPlanId'
>;

export function getCachedInvoiceById(
  queryClient: QueryClient,
  invoiceId: string
): InvoiceResponse | undefined {
  if (!isLikelyConvexDocumentId(invoiceId)) {
    return undefined;
  }

  return queryClient.getQueryData<InvoiceResponse>(
    invoiceQueries.detail(invoiceId).queryKey
  );
}

function findCachedInvoiceListItem(
  queryClient: QueryClient,
  invoiceId: string
): InvoiceListItem | null {
  const listQueries = queryClient.getQueryCache().findAll({
    predicate: (query) => query.queryKey[1] === INVOICE_LIST_QUERY_NAME
  });

  for (const query of listQueries) {
    const list = queryClient.getQueryData<InvoiceListResponse>(query.queryKey);
    const invoice = list?.data.find((item) => item.id === invoiceId);
    if (invoice) {
      return invoice;
    }
  }

  return null;
}

function getCachedDentistCommissionRate(
  queryClient: QueryClient,
  dentistId: string
): number | null {
  const detail = queryClient.getQueryData<DentistResponse>(
    dentistQueries.detail(dentistId).queryKey
  );
  if (typeof detail?.commissionRate === 'number') {
    return detail.commissionRate;
  }

  const listQueries = queryClient.getQueryCache().findAll({
    predicate: (query) => query.queryKey[1] === DENTIST_LIST_QUERY_NAME
  });

  for (const query of listQueries) {
    const list = queryClient.getQueryData<{ data: DentistResponse[] }>(
      query.queryKey
    );
    const dentist = list?.data.find((item) => item.id === dentistId);
    if (typeof dentist?.commissionRate === 'number') {
      return dentist.commissionRate;
    }
  }

  return null;
}

export function resolveCachedInvoiceForStatImpacts(
  queryClient: QueryClient,
  invoiceId: string
): InvoiceStatSource | null {
  const detail = getCachedInvoiceById(queryClient, invoiceId);
  if (detail) {
    return detail;
  }

  return findCachedInvoiceListItem(queryClient, invoiceId);
}

export interface VisitInvoiceDeleteFallback {
  id?: string;
  invoiceId: string;
  patientId: string;
  dentistId: string;
  treatmentPlanId?: string | null;
  totalPrice: number | string;
  invoicePaidAmount?: number | string | null;
  commissionRate?: number | null;
}

export function buildInvoiceStatSourceFromVisit(
  visit: VisitInvoiceDeleteFallback
): InvoiceStatSource {
  const visitSummary = {
    id: visit.invoiceId,
    title: null,
    dentistId: visit.dentistId,
    dentistName: '',
    commissionRate: visit.commissionRate ?? null,
    startTime: null,
    scheduledAt: null,
    branchName: null,
    notes: null
  } as NonNullable<InvoiceStatSource['visit']>;

  return {
    id: visit.invoiceId as InvoiceStatSource['id'],
    totalAmount: String(visit.totalPrice ?? '0'),
    paidAmount: String(visit.invoicePaidAmount ?? '0'),
    payments: [],
    patientId: visit.patientId as InvoiceStatSource['patientId'],
    dentistId: visit.dentistId as InvoiceStatSource['dentistId'],
    treatmentPlanId: (visit.treatmentPlanId ??
      null) as InvoiceStatSource['treatmentPlanId'],
    visit: visitSummary
  };
}

export function resolveInvoiceForDeleteStatImpacts(
  queryClient: QueryClient,
  invoiceId: string,
  visitFallback?: VisitInvoiceDeleteFallback | null
): InvoiceStatSource | null {
  const cached = resolveCachedInvoiceForStatImpacts(queryClient, invoiceId);
  if (cached) {
    return cached;
  }

  if (visitFallback && visitFallback.invoiceId === invoiceId) {
    return buildInvoiceStatSourceFromVisit(visitFallback);
  }

  return null;
}

export function getInvoiceCommissionRate(
  invoice: Pick<InvoiceStatSource, 'visit' | 'dentistId'>,
  queryClient?: QueryClient
): number | null {
  const visitCommissionRate = invoice.visit?.commissionRate;
  if (typeof visitCommissionRate === 'number') {
    return visitCommissionRate;
  }

  if (!queryClient || !invoice.dentistId) {
    return null;
  }

  return getCachedDentistCommissionRate(queryClient, invoice.dentistId);
}

export function resolveInvoicePatientFamilyId(
  queryClient: QueryClient,
  patientId: string
): string | null {
  const patient = queryClient.getQueryData<PatientResponse>(
    patientQueries.detail(patientId).queryKey
  );

  return patient?.familyId ?? patient?.family?.id ?? null;
}

export interface InvoiceBillingBeforeEntry {
  invoiceId: string;
  totalAmount: number;
  paidAmount: number;
  resourceDentistId: string;
  commissionRate: number | null;
  patientId: string;
  familyId: string | null;
}

export type InvoiceBillingBeforeState = Map<string, InvoiceBillingBeforeEntry>;

export function captureInvoiceBillingBeforeState(
  queryClient: QueryClient,
  visits: ReadonlyArray<{ invoiceId?: string | null }>
): InvoiceBillingBeforeState {
  const before: InvoiceBillingBeforeState = new Map();

  for (const visit of visits) {
    if (!visit.invoiceId || before.has(visit.invoiceId)) {
      continue;
    }

    const invoice = resolveCachedInvoiceForStatImpacts(
      queryClient,
      visit.invoiceId
    );
    const resourceDentistId = invoice
      ? resolveResourceDentistId(invoice)
      : null;
    if (!invoice || !resourceDentistId) {
      continue;
    }

    before.set(visit.invoiceId, {
      invoiceId: visit.invoiceId,
      totalAmount: parseMoneyAmount(invoice.totalAmount),
      paidAmount: parseMoneyAmount(invoice.paidAmount),
      resourceDentistId,
      commissionRate: getInvoiceCommissionRate(invoice, queryClient),
      patientId: invoice.patientId,
      familyId: resolveInvoicePatientFamilyId(queryClient, invoice.patientId)
    });
  }

  return before;
}

export function collectBillingSyncTreasuryStatImpactsFromBefore(
  queryClient: QueryClient,
  before: InvoiceBillingBeforeState,
  eventMs?: number
): StatImpact[] {
  const impacts: StatImpact[] = [];

  for (const [invoiceId, entry] of before) {
    const invoice = resolveCachedInvoiceForStatImpacts(queryClient, invoiceId);
    if (!invoice) {
      continue;
    }

    const nextPaidAmount = parseMoneyAmount(invoice.paidAmount);
    const paidDelta = nextPaidAmount - entry.paidAmount;
    if (paidDelta === 0) {
      continue;
    }

    impacts.push(
      ...buildBillingPaymentDeltaImpacts({
        resourceDentistId: entry.resourceDentistId,
        amountDelta: paidDelta,
        receivedAtMs: eventMs ?? Date.now(),
        commissionRate: entry.commissionRate,
        paymentsCountDelta: 0
      })
    );
  }

  return impacts;
}

export function collectInvoiceDeleteStatImpacts(input: {
  queryClient: QueryClient;
  invoice: InvoiceStatSource;
  deletedAtMs?: number;
}): StatImpact[] {
  const resourceDentistId = resolveResourceDentistId(input.invoice);
  if (!resourceDentistId) {
    return [];
  }

  const commissionRate = getInvoiceCommissionRate(
    input.invoice,
    input.queryClient
  );
  const totalAmount = parseMoneyAmount(input.invoice.totalAmount);
  const paidAmount = parseMoneyAmount(input.invoice.paidAmount);
  const fallbackReceivedAtMs = input.deletedAtMs ?? Date.now();
  const impacts: StatImpact[] = [
    ...buildBillingOutstandingChangeImpacts({
      resourceDentistId,
      previousTotalAmount: totalAmount,
      previousPaidAmount: paidAmount,
      nextTotalAmount: 0,
      nextPaidAmount: 0,
      commissionRate
    })
  ];

  const paymentLines = (input.invoice.payments ?? []).filter(
    (payment) => parseMoneyAmount(payment.amount) > 0
  );
  if (paymentLines.length > 0) {
    for (const payment of paymentLines) {
      const amount = parseMoneyAmount(payment.amount);
      const parsedReceivedAtMs = Date.parse(payment.receivedAt);
      const receivedAtMs = Number.isFinite(parsedReceivedAtMs)
        ? parsedReceivedAtMs
        : fallbackReceivedAtMs;

      impacts.push(
        ...buildBillingPaymentDeltaImpacts({
          resourceDentistId,
          amountDelta: -amount,
          receivedAtMs,
          commissionRate,
          paymentsCountDelta: -1
        })
      );
    }

    return impacts;
  }

  if (paidAmount !== 0) {
    impacts.push(
      ...buildBillingPaymentDeltaImpacts({
        resourceDentistId,
        amountDelta: -paidAmount,
        receivedAtMs: fallbackReceivedAtMs,
        commissionRate,
        paymentsCountDelta: -1
      })
    );
  }

  return impacts;
}

export function collectDeleteStatImpactsForVisitDeletes(
  queryClient: QueryClient,
  options: {
    deleteVisitIds: readonly string[];
    visits: readonly VisitInvoiceDeleteFallback[];
    shouldRemoveInvoice: (visit: VisitInvoiceDeleteFallback) => boolean;
  }
): StatImpact[] {
  const impacts: StatImpact[] = [];

  for (const visitId of options.deleteVisitIds) {
    const visit = options.visits.find((item) => item.id === visitId);
    if (!visit?.invoiceId || !options.shouldRemoveInvoice(visit)) {
      continue;
    }

    const invoice = resolveInvoiceForDeleteStatImpacts(
      queryClient,
      visit.invoiceId,
      visit
    );
    if (!invoice) {
      continue;
    }

    impacts.push(
      ...collectInvoiceDeleteStatImpacts({
        queryClient,
        invoice
      })
    );
  }

  return impacts;
}

export function applyDeleteStatImpactsForVisitDeletes(
  queryClient: QueryClient,
  options: {
    deleteVisitIds: readonly string[];
    visits: readonly VisitInvoiceDeleteFallback[];
    shouldRemoveInvoice: (visit: VisitInvoiceDeleteFallback) => boolean;
  }
): StatOptimisticSnapshot | null {
  const impacts = collectDeleteStatImpactsForVisitDeletes(queryClient, options);
  if (impacts.length === 0) {
    return null;
  }

  return applyStatImpacts(queryClient, impacts);
}

export function mapVisitToInvoiceDeleteFallback(visit: {
  id: string;
  invoiceId?: string | null;
  patientId: string;
  dentistId: string;
  treatmentPlanId?: string | null;
  totalPrice: number | string;
  invoicePaidAmount?: number | string | null;
  commissionRate?: number | null;
}): (VisitInvoiceDeleteFallback & { id: string }) | null {
  if (!visit.invoiceId) {
    return null;
  }

  return {
    id: visit.id,
    invoiceId: visit.invoiceId,
    patientId: visit.patientId,
    dentistId: visit.dentistId,
    treatmentPlanId: visit.treatmentPlanId,
    totalPrice: visit.totalPrice,
    invoicePaidAmount: visit.invoicePaidAmount,
    commissionRate: visit.commissionRate
  };
}

export function applyInvoiceDeleteStatImpacts(
  queryClient: QueryClient,
  invoiceId: string,
  visitFallback?: VisitInvoiceDeleteFallback | null
): StatOptimisticSnapshot | null {
  const invoice = resolveInvoiceForDeleteStatImpacts(
    queryClient,
    invoiceId,
    visitFallback
  );
  if (!invoice) {
    return null;
  }

  const impacts = collectInvoiceDeleteStatImpacts({
    queryClient,
    invoice
  });
  if (impacts.length === 0) {
    return null;
  }

  return applyStatImpacts(queryClient, impacts);
}

export function mergeStatOptimisticSnapshots(
  first: StatOptimisticSnapshot,
  second: StatOptimisticSnapshot
): StatOptimisticSnapshot {
  return {
    rollback: () => {
      second.rollback();
      first.rollback();
    },
    skippedQueryNames: new Set([
      ...first.skippedQueryNames,
      ...second.skippedQueryNames
    ])
  };
}

export function resolveResourceDentistId(source: {
  dentistId?: string | null;
  visit?: { dentistId?: string } | null;
}): string | null {
  if (typeof source.dentistId === 'string' && source.dentistId.length > 0) {
    return source.dentistId;
  }

  const visitDentistId = source.visit?.dentistId;
  if (typeof visitDentistId === 'string' && visitDentistId.length > 0) {
    return visitDentistId;
  }

  return null;
}

export function collectInvoicePaymentAddStatImpacts(input: {
  resourceDentistId: string;
  commissionRate: number | null;
  patientId: string;
  familyId: string | null;
  paymentAmount: number;
  receivedAtMs: number;
  totalAmount: number;
  previousPaidAmount: number;
  nextPaidAmount: number;
}): StatImpact[] {
  return [
    ...buildBillingPaymentAddImpacts({
      resourceDentistId: input.resourceDentistId,
      amount: input.paymentAmount,
      receivedAtMs: input.receivedAtMs,
      commissionRate: input.commissionRate
    }),
    ...collectInvoiceOutstandingChangeStatImpacts({
      resourceDentistId: input.resourceDentistId,
      commissionRate: input.commissionRate,
      previousTotalAmount: input.totalAmount,
      previousPaidAmount: input.previousPaidAmount,
      nextTotalAmount: input.totalAmount,
      nextPaidAmount: input.nextPaidAmount,
      patientId: input.patientId,
      familyId: input.familyId
    })
  ];
}

export function collectInvoicePaymentDeltaStatImpacts(input: {
  resourceDentistId: string;
  commissionRate: number | null;
  patientId: string;
  familyId: string | null;
  amountDelta: number;
  receivedAtMs: number;
  previousReceivedAtMs?: number;
  paymentsCountDelta: number;
  totalAmount: number;
  previousPaidAmount: number;
  nextPaidAmount: number;
}): StatImpact[] {
  return [
    ...buildBillingPaymentDeltaImpacts({
      resourceDentistId: input.resourceDentistId,
      amountDelta: input.amountDelta,
      receivedAtMs: input.receivedAtMs,
      previousReceivedAtMs: input.previousReceivedAtMs,
      commissionRate: input.commissionRate,
      paymentsCountDelta: input.paymentsCountDelta
    }),
    ...collectInvoiceOutstandingChangeStatImpacts({
      resourceDentistId: input.resourceDentistId,
      commissionRate: input.commissionRate,
      previousTotalAmount: input.totalAmount,
      previousPaidAmount: input.previousPaidAmount,
      nextTotalAmount: input.totalAmount,
      nextPaidAmount: input.nextPaidAmount,
      patientId: input.patientId,
      familyId: input.familyId
    })
  ];
}

export function collectInvoiceOutstandingChangeStatImpacts(input: {
  resourceDentistId: string;
  commissionRate: number | null;
  previousTotalAmount: number;
  previousPaidAmount: number;
  nextTotalAmount: number;
  nextPaidAmount: number;
  patientId?: string;
  familyId?: string | null;
}): StatImpact[] {
  const invoicedDelta = input.nextTotalAmount - input.previousTotalAmount;
  const paidDelta = input.nextPaidAmount - input.previousPaidAmount;
  const previousUnpaid = Math.max(
    0,
    input.previousTotalAmount - input.previousPaidAmount
  );
  const nextUnpaid = Math.max(0, input.nextTotalAmount - input.nextPaidAmount);
  const unpaidDelta = nextUnpaid - previousUnpaid;

  const impacts = buildBillingOutstandingChangeImpacts({
    resourceDentistId: input.resourceDentistId,
    previousTotalAmount: input.previousTotalAmount,
    previousPaidAmount: input.previousPaidAmount,
    nextTotalAmount: input.nextTotalAmount,
    nextPaidAmount: input.nextPaidAmount,
    commissionRate: input.commissionRate
  });

  if (input.patientId) {
    impacts.push(
      ...buildPatientFinancialImpacts({
        patientId: input.patientId,
        familyId: input.familyId ?? null,
        deltaInvoiced: invoicedDelta,
        deltaPaid: paidDelta,
        deltaUnpaid: unpaidDelta
      })
    );
  }

  return impacts;
}
