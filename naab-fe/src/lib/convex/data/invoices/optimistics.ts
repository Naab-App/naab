import { api as convexApi } from '@/lib/convex/api';
import type {
  DashboardTodayVisit,
  DashboardTodayVisitsResponse
} from '@/lib/convex/data/dashboard/types';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import type {
  AddInvoicePaymentRequest,
  AddInvoiceSplitPaymentRequest,
  InvoiceListItem,
  InvoiceListResponse,
  InvoicePayment,
  InvoiceResponse
} from '@/lib/convex/data/invoices/types';
import type {
  TreatmentPlanListItem,
  TreatmentPlanResponse,
  TreatmentPlansListResponse
} from '@/lib/convex/data/treatment-plans/types';
import type {
  GetVisitsQueryParams,
  VisitListResponse,
  VisitResponse
} from '@/lib/convex/data/visits/types';
import {
  type QueryCacheSnapshot,
  createOptimisticId,
  isOptimisticId,
  isRecord,
  removeEntityFromConvexListQueries,
  restoreQueryCacheSnapshots,
  setQueryDataWithSnapshot,
  syncEntityInConvexListQueries,
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots,
  updateMatchingConvexQueryDataWithSnapshots,
  updateMetaTotal
} from '@/lib/convex/optimistics';
import { mapLegacyInvoiceStatus } from '@naab/shared/billing';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const OPTIMISTIC_INVOICE_ID_PREFIX = 'optimistic-invoice:';
const OPTIMISTIC_PAYMENT_ID_PREFIX = 'optimistic-payment:';
const INVOICE_LIST_QUERY_NAME = getFunctionName(
  convexApi.invoices.listDetailedPage
);
const INVOICE_DETAIL_QUERY_NAME = getFunctionName(
  convexApi.invoices.getDetailed
);
const VISIT_LIST_QUERY_NAME = getFunctionName(convexApi.visits.listDetailed);
const VISIT_DETAIL_QUERY_NAME = getFunctionName(convexApi.visits.getDetailed);
const DASHBOARD_TODAY_VISITS_QUERY_NAME = getFunctionName(
  convexApi.dashboard.getTodayVisits
);
const TREATMENT_PLAN_LIST_QUERY_NAME = getFunctionName(
  convexApi.treatmentPlans.listDetailed
);
const TREATMENT_PLAN_DETAIL_QUERY_NAME = getFunctionName(
  convexApi.treatmentPlans.getDetailed
);
const INVOICE_PAYMENT_QUERY_NAMES = new Set([
  INVOICE_LIST_QUERY_NAME,
  INVOICE_DETAIL_QUERY_NAME
]);
const VISIT_PAYMENT_QUERY_NAMES = new Set([
  VISIT_LIST_QUERY_NAME,
  VISIT_DETAIL_QUERY_NAME,
  DASHBOARD_TODAY_VISITS_QUERY_NAME
]);
const TREATMENT_PLAN_PAYMENT_QUERY_NAMES = new Set([
  TREATMENT_PLAN_LIST_QUERY_NAME,
  TREATMENT_PLAN_DETAIL_QUERY_NAME
]);

type InvoiceWithPayments = InvoiceListItem | InvoiceResponse;
type OptimisticPaymentMethod = NonNullable<
  AddInvoicePaymentRequest['paymentMethod']
>;
type VisitPaymentCacheData =
  | VisitListResponse
  | VisitResponse
  | DashboardTodayVisitsResponse;
type TreatmentPlanPaymentCacheData =
  | TreatmentPlansListResponse
  | TreatmentPlanResponse;
type InvoicePaymentCacheData = InvoiceResponse | InvoiceListResponse;

interface PaymentEntryInput {
  optimisticPaymentId: string;
  amount: number;
  paymentMethod: OptimisticPaymentMethod;
  notes?: string;
  receivedAt?: string;
}
interface InvoicePaymentPatch {
  invoiceId: string;
  entries: PaymentEntryInput[];
  paidByPatientId: string;
}
interface ConfirmedPaymentCacheUpdate {
  invoiceId: string;
  delta: number;
}
interface OptimisticInvoicePaymentSnapshot {
  optimisticPaymentIds: string[];
  rollback: () => void;
}
interface OptimisticInvoiceMutationSnapshot {
  rollback: () => void;
}
interface OptimisticInvoicePaymentMutationSnapshot extends OptimisticInvoiceMutationSnapshot {
  invoiceId: string | null;
  delta: number;
}
type InvoiceListPaymentTransform = (
  invoice: InvoiceListItem,
  paymentId: string,
  amount?: number
) => { invoice: InvoiceListItem; delta: number } | null;

const getVisitListArgs = (
  args: Record<string, unknown> | null
): GetVisitsQueryParams => (args as GetVisitsQueryParams | null) ?? {};

function parseAmount(value: number | string): number | null {
  const parsed =
    typeof value === 'number' ? value : Number.parseFloat(String(value));

  return Number.isFinite(parsed) ? parsed : null;
}
function toAmountString(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}
function createOptimisticPaymentId() {
  return createOptimisticId(OPTIMISTIC_PAYMENT_ID_PREFIX);
}
export function createOptimisticInvoiceId() {
  return createOptimisticId(OPTIMISTIC_INVOICE_ID_PREFIX);
}
export function isOptimisticInvoiceId(id: string | null | undefined): boolean {
  return isOptimisticId(id, OPTIMISTIC_INVOICE_ID_PREFIX);
}
function toPaymentMethod(
  method: OptimisticPaymentMethod
): InvoicePayment['paymentMethod'] {
  switch (method) {
    case 'bank_transfer':
      return 'bank_transfer';
    case 'credit':
      return 'credit';
    case 'credit_card':
    case 'card':
      return 'credit_card';
    default:
      return 'cash';
  }
}
function getPaymentSourceType(
  method: OptimisticPaymentMethod
): InvoicePayment['sourceType'] {
  return method === 'credit' ? 'patient_balance' : 'direct_payment';
}
function getInvoiceCommissionRate(invoice: InvoiceWithPayments): number | null {
  const commissionRate = invoice.visit?.commissionRate;

  return typeof commissionRate === 'number' ? commissionRate : null;
}
function getPayerDisplayNameFromInvoice(
  invoice: InvoiceWithPayments,
  paidByPatientId: string
): string {
  const names = [
    invoice.patientId === paidByPatientId
      ? invoice.patient?.fullName
      : undefined,
    invoice.billingPatient?.id === paidByPatientId
      ? invoice.billingPatient.fullName
      : undefined,
    invoice.familyHeadPatient?.id === paidByPatientId
      ? invoice.familyHeadPatient.fullName
      : undefined
  ];
  for (const name of names) {
    const trimmed = name?.trim();
    if (trimmed) return trimmed;
  }

  return '-';
}
function buildOptimisticPayment(
  invoice: InvoiceWithPayments,
  entry: PaymentEntryInput,
  paymentNumber: number,
  nowIso: string,
  paidByPatientId: string,
  paidByPatientName: string
): InvoicePayment {
  const commissionRate = getInvoiceCommissionRate(invoice);

  return {
    id: entry.optimisticPaymentId as InvoicePayment['id'],
    invoiceId: invoice.id,
    patientId: invoice.patientId,
    paidByPatientId: paidByPatientId as InvoicePayment['paidByPatientId'],
    paidByPatientName,
    organizationId: invoice.organizationId,
    paymentNumber,
    amount: toAmountString(entry.amount),
    paymentMethod: toPaymentMethod(entry.paymentMethod),
    sourceType: getPaymentSourceType(entry.paymentMethod),
    isReadOnly: entry.paymentMethod === 'credit',
    reference: null,
    receivedAt: entry.receivedAt ?? nowIso,
    notes: entry.notes ?? null,
    createdAt: nowIso,
    updatedAt: nowIso,
    viewerDentistShare:
      commissionRate === null
        ? undefined
        : toAmountString((entry.amount * commissionRate) / 100)
  };
}
function getTotalPaymentAmount(entries: PaymentEntryInput[]): number {
  return entries.reduce((sum, entry) => sum + entry.amount, 0);
}
function applyPaymentDeltaToInvoiceTotals<TInvoice extends InvoiceWithPayments>(
  invoice: TInvoice,
  delta: number
): TInvoice {
  const totalAmount = parseAmount(invoice.totalAmount) ?? 0;
  const currentPaidAmount = parseAmount(invoice.paidAmount) ?? 0;
  const paidAmount = Math.min(
    totalAmount,
    Math.max(0, currentPaidAmount + delta)
  );
  const balance = Math.max(0, totalAmount - paidAmount);

  return {
    ...invoice,
    paidAmount: toAmountString(paidAmount),
    balance: toAmountString(balance),
    status: mapLegacyInvoiceStatus({ totalAmount, paidAmount }) ?? 'pending'
  };
}
function applyPaymentToInvoice<TInvoice extends InvoiceWithPayments>(
  invoice: TInvoice,
  patch: InvoicePaymentPatch,
  nowIso: string
): TInvoice {
  if (invoice.id !== patch.invoiceId || patch.entries.length === 0) {
    return invoice;
  }
  const withTotals = applyPaymentDeltaToInvoiceTotals(
    invoice,
    getTotalPaymentAmount(patch.entries)
  );
  const existingPaymentCount = invoice.payments.length;
  const paidByPatientName = getPayerDisplayNameFromInvoice(
    invoice,
    patch.paidByPatientId
  );
  const optimisticPayments = patch.entries.map((entry, index) =>
    buildOptimisticPayment(
      invoice,
      entry,
      existingPaymentCount + patch.entries.length - index,
      nowIso,
      patch.paidByPatientId,
      paidByPatientName
    )
  );

  return {
    ...withTotals,
    payments: [...optimisticPayments, ...invoice.payments]
  };
}
function replaceOptimisticPaymentIdsInInvoice<
  TInvoice extends InvoiceWithPayments
>(
  invoice: TInvoice,
  optimisticPaymentIds: string[],
  paymentIds: string[]
): TInvoice {
  if (optimisticPaymentIds.length === 0 || invoice.payments.length === 0) {
    return invoice;
  }
  const idByOptimisticId = new Map(
    optimisticPaymentIds.map((id, index) => [id, paymentIds[index]])
  );
  let didChange = false;
  const payments = invoice.payments.map((payment) => {
    const paymentId = idByOptimisticId.get(payment.id);
    if (!paymentId) return payment;
    didChange = true;

    return { ...payment, id: paymentId as InvoicePayment['id'] };
  });

  return didChange ? { ...invoice, payments } : invoice;
}
function renumberPayments<TPayment extends InvoicePayment>(
  payments: TPayment[]
): TPayment[] {
  const total = payments.length;

  return payments.map((payment, index) => ({
    ...payment,
    paymentNumber: total - index
  }));
}
function applyConfirmedPaymentAmountToInvoice<
  TInvoice extends InvoiceWithPayments
>(
  invoice: TInvoice,
  paymentId: string,
  amount: number
): { invoice: TInvoice; delta: number } | null {
  const payment = invoice.payments.find((item) => item.id === paymentId);
  if (!payment) return null;
  const previousAmount = parseAmount(payment.amount);
  if (previousAmount === null) return null;
  const delta = amount - previousAmount;
  const withTotals = applyPaymentDeltaToInvoiceTotals(invoice, delta);

  return {
    invoice: {
      ...withTotals,
      payments: invoice.payments.map((item) =>
        item.id === paymentId
          ? { ...item, amount: toAmountString(amount) }
          : item
      )
    },
    delta
  };
}
function applyConfirmedPaymentDeletionToInvoice<
  TInvoice extends InvoiceWithPayments
>(
  invoice: TInvoice,
  paymentId: string
): { invoice: TInvoice; delta: number } | null {
  const payment = invoice.payments.find((item) => item.id === paymentId);
  if (!payment) return null;
  const amount = parseAmount(payment.amount);
  if (amount === null) return null;
  const delta = -amount;
  const withTotals = applyPaymentDeltaToInvoiceTotals(invoice, delta);

  return {
    invoice: {
      ...withTotals,
      payments: renumberPayments(
        invoice.payments.filter((item) => item.id !== paymentId)
      )
    },
    delta
  };
}
function matchesInvoiceListStatus(
  invoice: InvoiceListItem,
  args: unknown
): boolean {
  if (!isRecord(args) || typeof args.status !== 'string') return true;

  return invoice.status === args.status;
}
function mapPaginatedList<
  TItem,
  TList extends { data: TItem[]; meta?: unknown }
>(
  previous: TList | undefined,
  mapFn: (item: TItem) => TItem
): TList | undefined {
  if (!previous) return previous;
  let didChange = false;
  const data = previous.data.map((item: TItem) => {
    const next = mapFn(item);
    if (next !== item) didChange = true;

    return next;
  });

  return didChange ? { ...previous, data } : previous;
}
function flatMapPaginatedList<
  TItem,
  TList extends { data: TItem[]; meta?: unknown }
>(
  previous: TList | undefined,
  mapFn: (item: TItem) => TItem,
  keepItem: (item: TItem) => boolean
): TList | undefined {
  if (!previous) return previous;
  let didChange = false;
  let removedCount = 0;
  const data = previous.data.flatMap((item: TItem) => {
    const next = mapFn(item);
    if (next === item) return [item];
    didChange = true;
    if (!keepItem(next)) {
      removedCount += 1;

      return [];
    }

    return [next];
  });

  return didChange
    ? {
        ...previous,
        data,
        meta: updateMetaTotal(previous.meta, -removedCount) as TList['meta']
      }
    : previous;
}
function mapCachedArray<T>(
  previous: T[] | undefined,
  mapFn: (item: T) => T
): T[] | undefined {
  if (!previous) return previous;
  let didChange = false;
  const data = previous.map((item) => {
    const next = mapFn(item);
    if (next !== item) didChange = true;

    return next;
  });

  return didChange ? data : previous;
}
function applyPaymentToInvoiceList(
  previous: InvoiceListResponse | undefined,
  patch: InvoicePaymentPatch,
  nowIso: string,
  args: unknown
): InvoiceListResponse | undefined {
  if (!previous) return previous;
  const existingIndex = previous.data.findIndex(
    (invoice) => invoice.id === patch.invoiceId
  );
  if (existingIndex === -1) return previous;
  const invoice = applyPaymentToInvoice(
    previous.data[existingIndex]!,
    patch,
    nowIso
  );
  if (!matchesInvoiceListStatus(invoice, args)) {
    return {
      ...previous,
      data: previous.data.filter((item) => item.id !== patch.invoiceId),
      meta: updateMetaTotal(previous.meta, -1) as InvoiceListResponse['meta']
    };
  }

  return {
    ...previous,
    data: previous.data.map((item) =>
      item.id === patch.invoiceId ? invoice : item
    )
  };
}
function flatMapInvoiceListOnPayment(
  previous: InvoiceListResponse | undefined,
  paymentId: string,
  args: unknown,
  onUpdate: (update: ConfirmedPaymentCacheUpdate) => void,
  apply: InvoiceListPaymentTransform,
  amount?: number
): InvoiceListResponse | undefined {
  return flatMapPaginatedList<InvoiceListItem, InvoiceListResponse>(
    previous,
    (invoice) => {
      const result = apply(invoice, paymentId, amount);
      if (!result) return invoice;
      onUpdate({ invoiceId: invoice.id, delta: result.delta });

      return result.invoice;
    },
    (invoice) => matchesInvoiceListStatus(invoice, args)
  );
}
function applyPaymentDeltaToVisit<
  TVisit extends VisitResponse | DashboardTodayVisit
>(visit: TVisit, invoiceId: string, delta: number): TVisit {
  if (visit.invoiceId !== invoiceId) return visit;
  const totalAmount = parseAmount(visit.totalPrice) ?? 0;
  const currentPaidAmount = parseAmount(visit.invoicePaidAmount ?? 0) ?? 0;
  const paidAmount = Math.min(
    totalAmount,
    Math.max(0, currentPaidAmount + delta)
  );

  return {
    ...visit,
    invoicePaidAmount: paidAmount,
    invoiceStatus:
      mapLegacyInvoiceStatus({ totalAmount, paidAmount }) ?? 'pending'
  };
}
function applyPaymentToVisit<
  TVisit extends VisitResponse | DashboardTodayVisit
>(visit: TVisit, patch: InvoicePaymentPatch): TVisit {
  return applyPaymentDeltaToVisit(
    visit,
    patch.invoiceId,
    getTotalPaymentAmount(patch.entries)
  );
}
function matchesVisitListInvoiceFilters(
  visit: VisitResponse,
  args: GetVisitsQueryParams
): boolean {
  if (
    args.invoiceStatus &&
    (visit.invoiceStatus ?? null) !== args.invoiceStatus
  ) {
    return false;
  }
  if (args.unpaidOnly) {
    if (!visit.invoiceId) return (parseAmount(visit.totalPrice) ?? 0) > 0;

    return visit.invoiceStatus !== 'paid';
  }

  return true;
}
function applyPaymentToVisitList(
  previous: VisitListResponse | undefined,
  patch: InvoicePaymentPatch,
  args: GetVisitsQueryParams
): VisitListResponse | undefined {
  return flatMapPaginatedList<VisitResponse, VisitListResponse>(
    previous,
    (visit) => applyPaymentToVisit(visit, patch),
    (visit) => matchesVisitListInvoiceFilters(visit, args)
  );
}
function applyPaymentToDashboardTodayVisits(
  previous: DashboardTodayVisitsResponse | undefined,
  patch: InvoicePaymentPatch
): DashboardTodayVisitsResponse | undefined {
  return mapCachedArray(previous, (visit) => applyPaymentToVisit(visit, patch));
}
function applyPaymentDeltaToTreatmentPlanInvoice<
  TPlan extends TreatmentPlanListItem | TreatmentPlanResponse
>(plan: TPlan, invoiceId: string, delta: number): TPlan {
  if (!plan.invoice || plan.invoice.id !== invoiceId) return plan;
  const totalAmount = parseAmount(plan.invoice.totalAmount) ?? 0;
  const currentPaidAmount = parseAmount(plan.invoice.paidAmount) ?? 0;
  const paidAmount = Math.min(
    totalAmount,
    Math.max(0, currentPaidAmount + delta)
  );
  const balance = Math.max(0, totalAmount - paidAmount);

  return {
    ...plan,
    invoice: {
      ...plan.invoice,
      paidAmount: toAmountString(paidAmount),
      balance: toAmountString(balance),
      status: mapLegacyInvoiceStatus({ totalAmount, paidAmount }) ?? 'pending'
    }
  };
}
function applyPaymentToTreatmentPlanInvoice<
  TPlan extends TreatmentPlanListItem | TreatmentPlanResponse
>(plan: TPlan, patch: InvoicePaymentPatch): TPlan {
  return applyPaymentDeltaToTreatmentPlanInvoice(
    plan,
    patch.invoiceId,
    getTotalPaymentAmount(patch.entries)
  );
}
function applyInvoiceSummaryToVisit<
  TVisit extends VisitResponse | DashboardTodayVisit
>(visit: TVisit, invoice: InvoiceResponse): TVisit {
  if (visit.invoiceId !== invoice.id) return visit;

  return {
    ...visit,
    invoicePaidAmount: invoice.paidAmount,
    invoiceStatus: invoice.status
  };
}
function applyInvoiceSummaryToTreatmentPlanInvoice<
  TPlan extends TreatmentPlanListItem | TreatmentPlanResponse
>(plan: TPlan, invoice: InvoiceResponse): TPlan {
  if (!plan.invoice || plan.invoice.id !== invoice.id) return plan;

  return {
    ...plan,
    invoice: {
      ...plan.invoice,
      invoiceNumber: invoice.invoiceNumber,
      totalAmount: invoice.totalAmount,
      paidAmount: invoice.paidAmount,
      balance: invoice.balance,
      status: invoice.status,
      updatedAt: invoice.updatedAt
    }
  };
}
function removeInvoiceFromInvoiceList(
  previous: InvoiceListResponse | undefined,
  invoiceId: string
): InvoiceListResponse | undefined {
  if (!previous) return previous;
  let removedCount = 0;
  const data = previous.data.filter((invoice) => {
    if (invoice.id !== invoiceId) return true;
    removedCount += 1;

    return false;
  });

  return removedCount > 0
    ? {
        ...previous,
        data,
        meta: updateMetaTotal(
          previous.meta,
          -removedCount
        ) as InvoiceListResponse['meta']
      }
    : previous;
}
function clearInvoiceFromVisit<
  TVisit extends VisitResponse | DashboardTodayVisit
>(visit: TVisit, invoiceId: string): TVisit {
  if (visit.invoiceId !== invoiceId) return visit;

  return {
    ...visit,
    invoiceId: null,
    invoiceStatus: null,
    invoicePaidAmount: null
  };
}
function clearInvoiceFromVisitList(
  previous: VisitListResponse | undefined,
  invoiceId: string,
  args: GetVisitsQueryParams
): VisitListResponse | undefined {
  return flatMapPaginatedList<VisitResponse, VisitListResponse>(
    previous,
    (visit) => clearInvoiceFromVisit(visit, invoiceId),
    (visit) => matchesVisitListInvoiceFilters(visit, args)
  );
}
function clearInvoiceFromDashboardTodayVisits(
  previous: DashboardTodayVisitsResponse | undefined,
  invoiceId: string
): DashboardTodayVisitsResponse | undefined {
  return mapCachedArray(previous, (visit) =>
    clearInvoiceFromVisit(visit, invoiceId)
  );
}
function clearInvoiceFromTreatmentPlan<
  TPlan extends TreatmentPlanListItem | TreatmentPlanResponse
>(plan: TPlan, invoiceId: string): TPlan {
  if (!plan.invoice || plan.invoice.id !== invoiceId) return plan;

  return { ...plan, invoice: null };
}
function getOptimisticBillingPatient(
  invoice: InvoiceWithPayments,
  billingPatientId: string | null
) {
  if (!billingPatientId || invoice.patient.id === billingPatientId) {
    return invoice.patient;
  }
  if (invoice.familyHeadPatient?.id === billingPatientId) {
    return invoice.familyHeadPatient;
  }

  return null;
}
function applyBillingPatientToInvoice<TInvoice extends InvoiceWithPayments>(
  invoice: TInvoice,
  invoiceId: string,
  billingPatientId: string | null
): TInvoice {
  if (invoice.id !== invoiceId) return invoice;
  const billingPatient = getOptimisticBillingPatient(invoice, billingPatientId);
  if (!billingPatient) return invoice;

  return {
    ...invoice,
    billingPatient,
    billingPatientOverrideId:
      billingPatient.id === invoice.patient.id ? null : billingPatient.id
  };
}
function runInvoicePaymentCacheUpdates(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  updater: (
    previous: InvoicePaymentCacheData | undefined,
    args: Record<string, unknown> | null,
    queryName: string
  ) => InvoicePaymentCacheData | undefined
): void {
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots(
    queryClient,
    snapshots,
    INVOICE_PAYMENT_QUERY_NAMES,
    (previous, args, _queryKey, queryName) =>
      updater(previous as InvoicePaymentCacheData | undefined, args, queryName)
  );
}
function runVisitPaymentCacheUpdates(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  updater: (
    previous: VisitPaymentCacheData | undefined,
    args: Record<string, unknown> | null,
    queryName: string
  ) => VisitPaymentCacheData | undefined
): void {
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots(
    queryClient,
    snapshots,
    VISIT_PAYMENT_QUERY_NAMES,
    (previous, args, _queryKey, queryName) =>
      updater(previous as VisitPaymentCacheData | undefined, args, queryName)
  );
}
function runTreatmentPlanPaymentCacheUpdates(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  updater: (
    previous: TreatmentPlanPaymentCacheData | undefined,
    queryName: string
  ) => TreatmentPlanPaymentCacheData | undefined
): void {
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots(
    queryClient,
    snapshots,
    TREATMENT_PLAN_PAYMENT_QUERY_NAMES,
    (previous, _args, _queryKey, queryName) =>
      updater(previous as TreatmentPlanPaymentCacheData | undefined, queryName)
  );
}
function updateInvoiceCaches(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  patch: InvoicePaymentPatch,
  nowIso: string
): void {
  setQueryDataWithSnapshot<InvoiceResponse>(
    queryClient,
    snapshots,
    invoiceQueries.detail(patch.invoiceId).queryKey,
    (previous) =>
      previous ? applyPaymentToInvoice(previous, patch, nowIso) : previous
  );
  updateMatchingConvexQueryDataWithSnapshots<InvoiceListResponse>(
    queryClient,
    snapshots,
    INVOICE_LIST_QUERY_NAME,
    (previous, args) => applyPaymentToInvoiceList(previous, patch, nowIso, args)
  );
}
function updateVisitCaches(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  patch: InvoicePaymentPatch
): void {
  runVisitPaymentCacheUpdates(
    queryClient,
    snapshots,
    (previous, args, queryName) => {
      if (queryName === VISIT_LIST_QUERY_NAME) {
        return applyPaymentToVisitList(
          previous as VisitListResponse | undefined,
          patch,
          getVisitListArgs(args)
        );
      }
      if (queryName === VISIT_DETAIL_QUERY_NAME) {
        return previous
          ? applyPaymentToVisit(previous as VisitResponse, patch)
          : previous;
      }

      return applyPaymentToDashboardTodayVisits(
        previous as DashboardTodayVisitsResponse | undefined,
        patch
      );
    }
  );
}
function updateTreatmentPlanCaches(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  patch: InvoicePaymentPatch
): void {
  runTreatmentPlanPaymentCacheUpdates(
    queryClient,
    snapshots,
    (previous, queryName) => {
      if (queryName === TREATMENT_PLAN_LIST_QUERY_NAME) {
        return mapPaginatedList<
          TreatmentPlanListItem,
          TreatmentPlansListResponse
        >(previous as TreatmentPlansListResponse | undefined, (plan) =>
          applyPaymentToTreatmentPlanInvoice(plan, patch)
        );
      }

      return previous
        ? applyPaymentToTreatmentPlanInvoice(
            previous as TreatmentPlanResponse,
            patch
          )
        : previous;
    }
  );
}
function updateVisitCachesWithPaymentDelta(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  update: ConfirmedPaymentCacheUpdate
): void {
  runVisitPaymentCacheUpdates(
    queryClient,
    snapshots,
    (previous, args, queryName) => {
      if (queryName === VISIT_LIST_QUERY_NAME) {
        return flatMapPaginatedList<VisitResponse, VisitListResponse>(
          previous as VisitListResponse | undefined,
          (visit) =>
            applyPaymentDeltaToVisit(visit, update.invoiceId, update.delta),
          (visit) =>
            matchesVisitListInvoiceFilters(visit, getVisitListArgs(args))
        );
      }
      if (queryName === VISIT_DETAIL_QUERY_NAME) {
        return previous
          ? applyPaymentDeltaToVisit(
              previous as VisitResponse,
              update.invoiceId,
              update.delta
            )
          : previous;
      }

      return mapCachedArray(
        previous as DashboardTodayVisitsResponse | undefined,
        (visit) =>
          applyPaymentDeltaToVisit(visit, update.invoiceId, update.delta)
      );
    }
  );
}
function updateTreatmentPlanCachesWithPaymentDelta(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  update: ConfirmedPaymentCacheUpdate
): void {
  runTreatmentPlanPaymentCacheUpdates(
    queryClient,
    snapshots,
    (previous, queryName) => {
      if (queryName === TREATMENT_PLAN_LIST_QUERY_NAME) {
        return mapPaginatedList<
          TreatmentPlanListItem,
          TreatmentPlansListResponse
        >(previous as TreatmentPlansListResponse | undefined, (plan) =>
          applyPaymentDeltaToTreatmentPlanInvoice(
            plan,
            update.invoiceId,
            update.delta
          )
        );
      }

      return previous
        ? applyPaymentDeltaToTreatmentPlanInvoice(
            previous as TreatmentPlanResponse,
            update.invoiceId,
            update.delta
          )
        : previous;
    }
  );
}
function createInvoicePaymentMutationSnapshot(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  update: ConfirmedPaymentCacheUpdate | null
): OptimisticInvoicePaymentMutationSnapshot {
  return {
    invoiceId: update?.invoiceId ?? null,
    delta: update?.delta ?? 0,
    rollback: () => restoreQueryCacheSnapshots(queryClient, snapshots)
  };
}
function applyInvoicePaymentChangeToCaches(
  queryClient: QueryClient,
  paymentId: string,
  options: { mode: 'amount'; amount: number | string } | { mode: 'delete' }
): OptimisticInvoicePaymentMutationSnapshot {
  const snapshots: QueryCacheSnapshot[] = [];
  const paymentUpdateRef: { current: ConfirmedPaymentCacheUpdate | null } = {
    current: null
  };
  const captureUpdate = (update: ConfirmedPaymentCacheUpdate) => {
    paymentUpdateRef.current ??= update;
  };
  if (options.mode === 'amount') {
    const parsedAmount = parseAmount(options.amount);
    if (parsedAmount === null || parsedAmount <= 0) {
      return createInvoicePaymentMutationSnapshot(queryClient, snapshots, null);
    }
    runInvoicePaymentCacheUpdates(
      queryClient,
      snapshots,
      (previous, args, queryName) => {
        if (queryName === INVOICE_DETAIL_QUERY_NAME) {
          const invoice = previous as InvoiceResponse | undefined;
          if (!invoice) return invoice;
          const result = applyConfirmedPaymentAmountToInvoice(
            invoice,
            paymentId,
            parsedAmount
          );
          if (!result) return invoice;
          captureUpdate({ invoiceId: invoice.id, delta: result.delta });

          return result.invoice;
        }

        return flatMapInvoiceListOnPayment(
          previous as InvoiceListResponse | undefined,
          paymentId,
          args,
          captureUpdate,
          (invoice, id, amount) =>
            applyConfirmedPaymentAmountToInvoice(invoice, id, amount!),
          parsedAmount
        );
      }
    );
  } else {
    runInvoicePaymentCacheUpdates(
      queryClient,
      snapshots,
      (previous, args, queryName) => {
        if (queryName === INVOICE_DETAIL_QUERY_NAME) {
          const invoice = previous as InvoiceResponse | undefined;
          if (!invoice) return invoice;
          const result = applyConfirmedPaymentDeletionToInvoice(
            invoice,
            paymentId
          );
          if (!result) return invoice;
          captureUpdate({ invoiceId: invoice.id, delta: result.delta });

          return result.invoice;
        }

        return flatMapInvoiceListOnPayment(
          previous as InvoiceListResponse | undefined,
          paymentId,
          args,
          captureUpdate,
          (invoice, id) => applyConfirmedPaymentDeletionToInvoice(invoice, id)
        );
      }
    );
  }
  const paymentUpdate = paymentUpdateRef.current;
  if (paymentUpdate && paymentUpdate.delta !== 0) {
    updateVisitCachesWithPaymentDelta(queryClient, snapshots, paymentUpdate);
    updateTreatmentPlanCachesWithPaymentDelta(
      queryClient,
      snapshots,
      paymentUpdate
    );
  }

  return createInvoicePaymentMutationSnapshot(
    queryClient,
    snapshots,
    paymentUpdate
  );
}
function toSinglePaymentPatch(
  invoiceId: string,
  body: AddInvoicePaymentRequest
): InvoicePaymentPatch | null {
  if (!body.paidByPatientId) return null;
  const amount = parseAmount(body.amount);
  if (amount === null || amount <= 0) return null;

  return {
    invoiceId,
    paidByPatientId: body.paidByPatientId,
    entries: [
      {
        amount,
        optimisticPaymentId: createOptimisticPaymentId(),
        paymentMethod: body.paymentMethod ?? 'cash',
        notes: body.notes,
        receivedAt: body.receivedAt
      }
    ]
  };
}
function toSplitPaymentPatch(
  invoiceId: string,
  body: AddInvoiceSplitPaymentRequest
): InvoicePaymentPatch | null {
  if (!body.paidByPatientId) return null;
  const entries = body.entries.flatMap((entry) => {
    const amount = parseAmount(entry.amount);
    if (amount === null || amount <= 0) return [];

    return [
      {
        amount,
        optimisticPaymentId: createOptimisticPaymentId(),
        paymentMethod: entry.paymentMethod,
        notes: entry.notes,
        receivedAt: entry.receivedAt
      }
    ];
  });
  if (entries.length === 0) return null;

  return { invoiceId, paidByPatientId: body.paidByPatientId, entries };
}

export function applyOptimisticInvoiceDelete(
  queryClient: QueryClient,
  invoiceId: string
): OptimisticInvoiceMutationSnapshot {
  const snapshots: QueryCacheSnapshot[] = [];
  runInvoicePaymentCacheUpdates(
    queryClient,
    snapshots,
    (previous, _args, queryName) => {
      if (queryName === INVOICE_DETAIL_QUERY_NAME) {
        const invoice = previous as InvoiceResponse | undefined;

        return invoice?.id === invoiceId ? undefined : invoice;
      }

      return removeInvoiceFromInvoiceList(
        previous as InvoiceListResponse | undefined,
        invoiceId
      );
    }
  );
  runVisitPaymentCacheUpdates(
    queryClient,
    snapshots,
    (previous, args, queryName) => {
      if (queryName === VISIT_LIST_QUERY_NAME) {
        return clearInvoiceFromVisitList(
          previous as VisitListResponse | undefined,
          invoiceId,
          getVisitListArgs(args)
        );
      }
      if (queryName === VISIT_DETAIL_QUERY_NAME) {
        return previous
          ? clearInvoiceFromVisit(previous as VisitResponse, invoiceId)
          : previous;
      }

      return clearInvoiceFromDashboardTodayVisits(
        previous as DashboardTodayVisitsResponse | undefined,
        invoiceId
      );
    }
  );
  runTreatmentPlanPaymentCacheUpdates(
    queryClient,
    snapshots,
    (previous, queryName) => {
      if (queryName === TREATMENT_PLAN_LIST_QUERY_NAME) {
        return mapPaginatedList<
          TreatmentPlanListItem,
          TreatmentPlansListResponse
        >(previous as TreatmentPlansListResponse | undefined, (plan) =>
          clearInvoiceFromTreatmentPlan(plan, invoiceId)
        );
      }

      return previous
        ? clearInvoiceFromTreatmentPlan(
            previous as TreatmentPlanResponse,
            invoiceId
          )
        : previous;
    }
  );

  return {
    rollback: () => restoreQueryCacheSnapshots(queryClient, snapshots)
  };
}
export function applyOptimisticInvoiceBillingPatient(
  queryClient: QueryClient,
  invoiceId: string,
  billingPatientId: string | null
): OptimisticInvoiceMutationSnapshot {
  const snapshots: QueryCacheSnapshot[] = [];
  runInvoicePaymentCacheUpdates(
    queryClient,
    snapshots,
    (previous, _args, queryName) => {
      if (queryName === INVOICE_DETAIL_QUERY_NAME) {
        const invoice = previous as InvoiceResponse | undefined;

        return invoice
          ? applyBillingPatientToInvoice(invoice, invoiceId, billingPatientId)
          : invoice;
      }

      return mapPaginatedList<InvoiceListItem, InvoiceListResponse>(
        previous as InvoiceListResponse | undefined,
        (invoice) =>
          applyBillingPatientToInvoice(invoice, invoiceId, billingPatientId)
      );
    }
  );

  return {
    rollback: () => restoreQueryCacheSnapshots(queryClient, snapshots)
  };
}
export function applyOptimisticInvoicePayment(
  queryClient: QueryClient,
  invoiceId: string,
  body: AddInvoicePaymentRequest | AddInvoiceSplitPaymentRequest
): OptimisticInvoicePaymentSnapshot {
  const patch =
    'entries' in body
      ? toSplitPaymentPatch(invoiceId, body as AddInvoiceSplitPaymentRequest)
      : toSinglePaymentPatch(invoiceId, body as AddInvoicePaymentRequest);
  const snapshots: QueryCacheSnapshot[] = [];
  const nowIso = new Date().toISOString();
  if (patch) {
    updateInvoiceCaches(queryClient, snapshots, patch, nowIso);
    updateVisitCaches(queryClient, snapshots, patch);
    updateTreatmentPlanCaches(queryClient, snapshots, patch);
  }
  const optimisticPaymentIds = patch
    ? patch.entries.map((entry) => entry.optimisticPaymentId)
    : [];

  return {
    optimisticPaymentIds,
    rollback: () => {
      for (const snapshot of snapshots.reverse()) {
        queryClient.setQueryData(snapshot.queryKey, snapshot.data);
      }
    }
  };
}
export function syncInvoicePaymentSummaryToRelatedCaches(
  queryClient: QueryClient,
  invoice: InvoiceResponse
): void {
  runVisitPaymentCacheUpdates(queryClient, [], (previous, args, queryName) => {
    if (queryName === VISIT_LIST_QUERY_NAME) {
      return flatMapPaginatedList<VisitResponse, VisitListResponse>(
        previous as VisitListResponse | undefined,
        (visit) => applyInvoiceSummaryToVisit(visit, invoice),
        (visit) => matchesVisitListInvoiceFilters(visit, getVisitListArgs(args))
      );
    }
    if (queryName === VISIT_DETAIL_QUERY_NAME) {
      return previous
        ? applyInvoiceSummaryToVisit(previous as VisitResponse, invoice)
        : previous;
    }

    return mapCachedArray(
      previous as DashboardTodayVisitsResponse | undefined,
      (visit) => applyInvoiceSummaryToVisit(visit, invoice)
    );
  });
  runTreatmentPlanPaymentCacheUpdates(
    queryClient,
    [],
    (previous, queryName) => {
      if (queryName === TREATMENT_PLAN_LIST_QUERY_NAME) {
        return mapPaginatedList<
          TreatmentPlanListItem,
          TreatmentPlansListResponse
        >(previous as TreatmentPlansListResponse | undefined, (plan) =>
          applyInvoiceSummaryToTreatmentPlanInvoice(plan, invoice)
        );
      }

      return previous
        ? applyInvoiceSummaryToTreatmentPlanInvoice(
            previous as TreatmentPlanResponse,
            invoice
          )
        : previous;
    }
  );
}
export function applyOptimisticInvoicePaymentAmount(
  queryClient: QueryClient,
  paymentId: string,
  amount: number | string
): OptimisticInvoicePaymentMutationSnapshot {
  return applyInvoicePaymentChangeToCaches(queryClient, paymentId, {
    mode: 'amount',
    amount
  });
}
export function applyOptimisticInvoicePaymentDeletion(
  queryClient: QueryClient,
  paymentId: string
): OptimisticInvoicePaymentMutationSnapshot {
  return applyInvoicePaymentChangeToCaches(queryClient, paymentId, {
    mode: 'delete'
  });
}
export function replaceOptimisticInvoicePaymentIds(
  queryClient: QueryClient,
  snapshot: OptimisticInvoicePaymentSnapshot,
  paymentIds: string[]
): void {
  if (snapshot.optimisticPaymentIds.length === 0 || paymentIds.length === 0) {
    return;
  }
  runInvoicePaymentCacheUpdates(
    queryClient,
    [],
    (previous, _args, queryName) => {
      if (queryName === INVOICE_DETAIL_QUERY_NAME) {
        return previous
          ? replaceOptimisticPaymentIdsInInvoice(
              previous as InvoiceResponse,
              snapshot.optimisticPaymentIds,
              paymentIds
            )
          : previous;
      }

      return mapPaginatedList<InvoiceListItem, InvoiceListResponse>(
        previous as InvoiceListResponse | undefined,
        (invoice) =>
          replaceOptimisticPaymentIdsInInvoice(
            invoice,
            snapshot.optimisticPaymentIds,
            paymentIds
          )
      );
    }
  );
}

export type VisitInvoiceBillingSnapshot = Pick<
  VisitResponse,
  | 'id'
  | 'invoiceId'
  | 'totalPrice'
  | 'invoicePaidAmount'
  | 'invoiceStatus'
  | 'treatmentPlanId'
  | 'status'
>;

function isInvoiceBillableVisitStatus(
  status: VisitResponse['status']
): boolean {
  return status === 'scheduled' || status === 'completed';
}

function applyTotalAmountToInvoice<TInvoice extends InvoiceWithPayments>(
  invoice: TInvoice,
  totalAmount: number
): TInvoice {
  const paidAmount = parseAmount(invoice.paidAmount) ?? 0;
  const balance = Math.max(0, totalAmount - paidAmount);

  return {
    ...invoice,
    totalAmount: toAmountString(totalAmount),
    balance: toAmountString(balance),
    status: mapLegacyInvoiceStatus({ totalAmount, paidAmount }) ?? 'pending'
  };
}

function applyVisitBillingSnapshotToVisit<TVisit extends VisitResponse>(
  visit: TVisit,
  snapshot: VisitInvoiceBillingSnapshot
): TVisit {
  if (visit.id !== snapshot.id) {
    return visit;
  }

  const totalAmount = parseAmount(snapshot.totalPrice) ?? 0;
  const paidAmount = parseAmount(snapshot.invoicePaidAmount ?? 0) ?? 0;

  return {
    ...visit,
    totalPrice: snapshot.totalPrice,
    invoicePaidAmount: snapshot.invoicePaidAmount,
    invoiceStatus: snapshot.invoiceId
      ? (mapLegacyInvoiceStatus({ totalAmount, paidAmount }) ??
        snapshot.invoiceStatus)
      : snapshot.invoiceStatus
  };
}

interface InvoiceBillingSummary {
  id: string;
  totalAmount: string;
  paidAmount: string;
  balance: string;
  status: InvoiceListItem['status'];
}

function applyTotalAmountToInvoiceSummary<
  TInvoice extends InvoiceBillingSummary
>(invoice: TInvoice, totalAmount: number): TInvoice {
  const paidAmount = parseAmount(invoice.paidAmount) ?? 0;
  const balance = Math.max(0, totalAmount - paidAmount);

  return {
    ...invoice,
    totalAmount: toAmountString(totalAmount),
    balance: toAmountString(balance),
    status: mapLegacyInvoiceStatus({ totalAmount, paidAmount }) ?? 'pending'
  };
}

function applyTotalAmountToTreatmentPlanInvoice<
  TPlan extends TreatmentPlanListItem | TreatmentPlanResponse
>(plan: TPlan, invoiceId: string, totalAmount: number): TPlan {
  if (!plan.invoice || plan.invoice.id !== invoiceId) {
    return plan;
  }

  return {
    ...plan,
    invoice: applyTotalAmountToInvoiceSummary(plan.invoice, totalAmount)
  };
}

function applyVisitBillingSnapshotToDashboardTodayVisit<
  TVisit extends DashboardTodayVisit
>(visit: TVisit, snapshot: VisitInvoiceBillingSnapshot): TVisit {
  if (visit.id !== snapshot.id) {
    return visit;
  }

  const totalAmount = parseAmount(snapshot.totalPrice) ?? 0;
  const paidAmount = parseAmount(snapshot.invoicePaidAmount ?? 0) ?? 0;

  return {
    ...visit,
    totalPrice: snapshot.totalPrice,
    invoicePaidAmount: snapshot.invoicePaidAmount,
    invoiceStatus: snapshot.invoiceId
      ? (mapLegacyInvoiceStatus({ totalAmount, paidAmount }) ??
        snapshot.invoiceStatus)
      : snapshot.invoiceStatus
  };
}

function computeInvoiceTotalAmountsFromVisits(
  visits: VisitInvoiceBillingSnapshot[]
): Map<string, number> {
  const totalsByInvoiceId = new Map<string, number>();
  const planVisitGroups = new Map<string, VisitInvoiceBillingSnapshot[]>();

  for (const visit of visits) {
    if (!visit.invoiceId) {
      continue;
    }

    if (!isInvoiceBillableVisitStatus(visit.status)) {
      continue;
    }

    if (visit.treatmentPlanId) {
      const group = planVisitGroups.get(visit.treatmentPlanId) ?? [];
      group.push(visit);
      planVisitGroups.set(visit.treatmentPlanId, group);
      continue;
    }

    totalsByInvoiceId.set(visit.invoiceId, parseAmount(visit.totalPrice) ?? 0);
  }

  for (const group of planVisitGroups.values()) {
    const invoiceId = group[0]?.invoiceId;
    if (!invoiceId) {
      continue;
    }

    const totalAmount = group.reduce(
      (sum, visit) => sum + (parseAmount(visit.totalPrice) ?? 0),
      0
    );
    totalsByInvoiceId.set(invoiceId, totalAmount);
  }

  return totalsByInvoiceId;
}

export function syncVisitBillingTotalsToInvoiceCaches(
  queryClient: QueryClient,
  visits: VisitInvoiceBillingSnapshot[]
): void {
  const totalsByInvoiceId = computeInvoiceTotalAmountsFromVisits(visits);
  if (totalsByInvoiceId.size === 0) {
    return;
  }

  const visitSnapshotsById = new Map(visits.map((visit) => [visit.id, visit]));

  runInvoicePaymentCacheUpdates(
    queryClient,
    [],
    (previous, _args, queryName) => {
      if (queryName === INVOICE_DETAIL_QUERY_NAME) {
        const invoice = previous as InvoiceResponse | undefined;
        if (!invoice) {
          return invoice;
        }

        const totalAmount = totalsByInvoiceId.get(invoice.id);
        if (totalAmount === undefined) {
          return invoice;
        }

        return applyTotalAmountToInvoice(invoice, totalAmount);
      }

      return mapPaginatedList<InvoiceListItem, InvoiceListResponse>(
        previous as InvoiceListResponse | undefined,
        (invoice) => {
          const totalAmount = totalsByInvoiceId.get(invoice.id);
          if (totalAmount === undefined) {
            return invoice;
          }

          return applyTotalAmountToInvoice(invoice, totalAmount);
        }
      );
    }
  );

  runVisitPaymentCacheUpdates(queryClient, [], (previous, _args, queryName) => {
    if (queryName === VISIT_LIST_QUERY_NAME) {
      return mapPaginatedList<VisitResponse, VisitListResponse>(
        previous as VisitListResponse | undefined,
        (visit) => {
          const snapshot = visitSnapshotsById.get(visit.id);

          return snapshot
            ? applyVisitBillingSnapshotToVisit(visit, snapshot)
            : visit;
        }
      );
    }

    if (queryName === VISIT_DETAIL_QUERY_NAME) {
      const visit = previous as VisitResponse | undefined;
      if (!visit) {
        return visit;
      }

      const snapshot = visitSnapshotsById.get(visit.id);

      return snapshot
        ? applyVisitBillingSnapshotToVisit(visit, snapshot)
        : visit;
    }

    return mapCachedArray(
      previous as DashboardTodayVisitsResponse | undefined,
      (visit) => {
        const snapshot = visitSnapshotsById.get(visit.id);

        return snapshot
          ? applyVisitBillingSnapshotToDashboardTodayVisit(visit, snapshot)
          : visit;
      }
    );
  });

  runTreatmentPlanPaymentCacheUpdates(
    queryClient,
    [],
    (previous, queryName) => {
      if (queryName === TREATMENT_PLAN_LIST_QUERY_NAME) {
        return mapPaginatedList<
          TreatmentPlanListItem,
          TreatmentPlansListResponse
        >(previous as TreatmentPlansListResponse | undefined, (plan) => {
          let nextPlan = plan;
          for (const [invoiceId, totalAmount] of totalsByInvoiceId) {
            nextPlan = applyTotalAmountToTreatmentPlanInvoice(
              nextPlan,
              invoiceId,
              totalAmount
            );
          }

          return nextPlan;
        });
      }

      const plan = previous as TreatmentPlanResponse | undefined;
      if (!plan) {
        return plan;
      }

      let nextPlan = plan;
      for (const [invoiceId, totalAmount] of totalsByInvoiceId) {
        nextPlan = applyTotalAmountToTreatmentPlanInvoice(
          nextPlan,
          invoiceId,
          totalAmount
        );
      }

      return nextPlan;
    }
  );
}

export function syncInvoiceToCache(
  queryClient: QueryClient,
  invoice: InvoiceResponse
) {
  queryClient.setQueryData(invoiceQueries.detail(invoice.id).queryKey, invoice);
  syncEntityInConvexListQueries<InvoiceListItem>(
    queryClient,
    INVOICE_LIST_QUERY_NAME,
    invoice
  );
}

export function removeInvoiceFromCache(
  queryClient: QueryClient,
  invoiceId: string
) {
  queryClient.removeQueries({
    queryKey: invoiceQueries.detail(invoiceId).queryKey,
    exact: true
  });
  removeEntityFromConvexListQueries<InvoiceListItem>(
    queryClient,
    INVOICE_LIST_QUERY_NAME,
    invoiceId
  );
}
