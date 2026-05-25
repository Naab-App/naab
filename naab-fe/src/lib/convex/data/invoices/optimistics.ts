import { api as convexApi } from '@/lib/convex/api';
import type {
  DashboardTodayVisit,
  DashboardTodayVisitsResponse
} from '@/lib/convex/data/dashboard/types';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import type {
  AddInvoicePaymentRequest,
  AddInvoiceSplitPaymentRequest,
  CreateInvoiceRequest,
  GetInvoicesQueryParams,
  InvoiceListItem,
  InvoiceListResponse,
  InvoicePayment,
  InvoiceResponse
} from '@/lib/convex/data/invoices/types';
import {
  applyOptimisticPatientBalanceAdjustment,
  applyOptimisticPatientBalanceRefund
} from '@/lib/convex/data/patients/optimistics';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import type { PatientResponse } from '@/lib/convex/data/patients/types';
import {
  type StatImpact,
  type StatOptimisticSnapshot,
  applyStatImpacts,
  captureInvoiceBillingBeforeState,
  collectInvoiceOutstandingChangeStatImpacts,
  collectInvoicePaymentAddStatImpacts,
  collectInvoicePaymentDeltaStatImpacts,
  mergeStatSnapshotIntoRollback,
  resolveResourceDentistId
} from '@/lib/convex/data/statistics/optimistics';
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
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import {
  type QueryCacheSnapshot,
  createOptimisticId,
  isOptimisticId,
  isRecord,
  removeEntityFromConvexListQueries,
  restoreQueryCacheSnapshots,
  setQueryDataWithSnapshot,
  syncEntityInConvexListQueries,
  takeConvexQuerySnapshotsForFunctionNames,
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
const CROSS_ENTITY_BILLING_QUERY_NAMES = new Set([
  ...INVOICE_PAYMENT_QUERY_NAMES,
  ...VISIT_PAYMENT_QUERY_NAMES,
  ...TREATMENT_PLAN_PAYMENT_QUERY_NAMES
]);

export function takeCrossEntityBillingCacheSnapshots(
  queryClient: QueryClient
): QueryCacheSnapshot[] {
  return takeConvexQuerySnapshotsForFunctionNames(
    queryClient,
    CROSS_ENTITY_BILLING_QUERY_NAMES
  );
}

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
function canUseInvoiceDetailQueryKey(invoiceId: string): boolean {
  return (
    !isOptimisticInvoiceId(invoiceId) && isLikelyConvexDocumentId(invoiceId)
  );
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

function resolveInvoicePatientFamilyId(
  queryClient: QueryClient,
  patientId: string
): string | null {
  const patient = queryClient.getQueryData<PatientResponse>(
    patientQueries.detail(patientId).queryKey
  );

  return patient?.familyId ?? patient?.family?.id ?? null;
}

function getCachedInvoiceById(
  queryClient: QueryClient,
  invoiceId: string
): InvoiceResponse | undefined {
  if (!canUseInvoiceDetailQueryKey(invoiceId)) {
    return undefined;
  }

  return queryClient.getQueryData<InvoiceResponse>(
    invoiceQueries.detail(invoiceId).queryKey
  );
}

function applyInvoiceStatImpacts(
  queryClient: QueryClient,
  impacts: StatImpact[]
): StatOptimisticSnapshot | null {
  if (impacts.length === 0) {
    return null;
  }

  return applyStatImpacts(queryClient, impacts);
}

function resolveCachedInvoiceForOutstandingChange(
  queryClient: QueryClient,
  invoiceId: string
): InvoiceListItem | InvoiceResponse | null {
  return (
    getCachedInvoiceById(queryClient, invoiceId) ??
    findCachedInvoiceListItem(queryClient, invoiceId)
  );
}

function collectOutstandingChangeImpactsForInvoice(
  queryClient: QueryClient,
  invoiceId: string,
  before: {
    totalAmount: number;
    paidAmount: number;
    resourceDentistId: string;
    commissionRate: number | null;
    patientId: string;
    familyId: string | null;
  }
): StatImpact[] {
  const invoice = resolveCachedInvoiceForOutstandingChange(
    queryClient,
    invoiceId
  );
  if (!invoice) {
    return [];
  }

  return collectInvoiceOutstandingChangeStatImpacts({
    resourceDentistId: before.resourceDentistId,
    commissionRate: before.commissionRate,
    previousTotalAmount: before.totalAmount,
    previousPaidAmount: before.paidAmount,
    nextTotalAmount: parseAmount(invoice.totalAmount) ?? 0,
    nextPaidAmount: parseAmount(invoice.paidAmount) ?? 0,
    patientId: before.patientId,
    familyId: before.familyId
  });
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
  update: ConfirmedPaymentCacheUpdate | null,
  patientBalanceRollback?: (() => void) | null,
  statSnapshot?: StatOptimisticSnapshot | null
): OptimisticInvoicePaymentMutationSnapshot {
  const rollbackBillingCaches = () => {
    restoreQueryCacheSnapshots(queryClient, snapshots);
    patientBalanceRollback?.();
  };

  return {
    invoiceId: update?.invoiceId ?? null,
    delta: update?.delta ?? 0,
    rollback: statSnapshot
      ? mergeStatSnapshotIntoRollback(rollbackBillingCaches, statSnapshot)
      : rollbackBillingCaches
  };
}

function findCachedInvoicePayment(
  queryClient: QueryClient,
  paymentId: string
): { payment: InvoicePayment; paidByPatientId: string } | null {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => query.queryKey[1] === INVOICE_DETAIL_QUERY_NAME
  });

  for (const query of queries) {
    const invoice = queryClient.getQueryData<InvoiceResponse>(query.queryKey);
    const payment = invoice?.payments.find((item) => item.id === paymentId);
    if (!payment) {
      continue;
    }

    return {
      payment,
      paidByPatientId: payment.paidByPatientId
    };
  }

  return null;
}

function applyOptimisticCreditPaymentBalanceChange(
  queryClient: QueryClient,
  paymentId: string,
  options: { mode: 'amount'; amount: number | string } | { mode: 'delete' }
): (() => void) | null {
  const cachedPayment = findCachedInvoicePayment(queryClient, paymentId);
  if (cachedPayment?.payment.paymentMethod !== 'credit') {
    return null;
  }

  const previousAmount = parseAmount(cachedPayment.payment.amount);
  if (previousAmount === null || previousAmount <= 0) {
    return null;
  }

  if (options.mode === 'delete') {
    return applyOptimisticPatientBalanceAdjustment(
      queryClient,
      cachedPayment.paidByPatientId,
      previousAmount
    );
  }

  const nextAmount = parseAmount(options.amount);
  if (nextAmount === null || nextAmount <= 0) {
    return null;
  }

  return applyOptimisticPatientBalanceAdjustment(
    queryClient,
    cachedPayment.paidByPatientId,
    previousAmount - nextAmount
  );
}

function applyInvoicePaymentChangeToCaches(
  queryClient: QueryClient,
  paymentId: string,
  options: { mode: 'amount'; amount: number | string } | { mode: 'delete' }
): OptimisticInvoicePaymentMutationSnapshot {
  const snapshots: QueryCacheSnapshot[] = [];
  const cachedPaymentBefore = findCachedInvoicePayment(queryClient, paymentId);
  const patientBalanceRollback = applyOptimisticCreditPaymentBalanceChange(
    queryClient,
    paymentId,
    options
  );
  const paymentUpdateRef: { current: ConfirmedPaymentCacheUpdate | null } = {
    current: null
  };
  const captureUpdate = (update: ConfirmedPaymentCacheUpdate) => {
    paymentUpdateRef.current ??= update;
  };
  if (options.mode === 'amount') {
    const parsedAmount = parseAmount(options.amount);
    if (parsedAmount === null || parsedAmount <= 0) {
      return createInvoicePaymentMutationSnapshot(
        queryClient,
        snapshots,
        null,
        patientBalanceRollback
      );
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

  let statSnapshot: StatOptimisticSnapshot | null = null;
  if (paymentUpdate && paymentUpdate.delta !== 0 && cachedPaymentBefore) {
    const invoice = getCachedInvoiceById(queryClient, paymentUpdate.invoiceId);
    const resourceDentistId = invoice
      ? resolveResourceDentistId(invoice)
      : null;
    if (invoice && resourceDentistId) {
      const receivedAtMs = Date.parse(cachedPaymentBefore.payment.receivedAt);
      const totalAmount = parseAmount(invoice.totalAmount) ?? 0;
      const nextPaidAmount = parseAmount(invoice.paidAmount) ?? 0;
      const previousPaidAmount = Math.max(
        0,
        nextPaidAmount - paymentUpdate.delta
      );
      statSnapshot = applyInvoiceStatImpacts(
        queryClient,
        collectInvoicePaymentDeltaStatImpacts({
          resourceDentistId,
          commissionRate: getInvoiceCommissionRate(invoice),
          patientId: cachedPaymentBefore.paidByPatientId,
          familyId: resolveInvoicePatientFamilyId(
            queryClient,
            cachedPaymentBefore.paidByPatientId
          ),
          amountDelta: paymentUpdate.delta,
          receivedAtMs: Number.isFinite(receivedAtMs)
            ? receivedAtMs
            : Date.now(),
          paymentsCountDelta: options.mode === 'delete' ? -1 : 0,
          totalAmount,
          previousPaidAmount,
          nextPaidAmount
        })
      );
    }
  }

  return createInvoicePaymentMutationSnapshot(
    queryClient,
    snapshots,
    paymentUpdate,
    patientBalanceRollback,
    statSnapshot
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
  let patientBalanceRollback: (() => void) | null = null;
  const invoiceBeforePayment = getCachedInvoiceById(queryClient, invoiceId);
  if (patch) {
    updateInvoiceCaches(queryClient, snapshots, patch, nowIso);
    updateVisitCaches(queryClient, snapshots, patch);
    updateTreatmentPlanCaches(queryClient, snapshots, patch);
    const creditAmount = patch.entries
      .filter((entry) => entry.paymentMethod === 'credit')
      .reduce((sum, entry) => sum + entry.amount, 0);
    if (creditAmount > 0) {
      patientBalanceRollback = applyOptimisticPatientBalanceRefund(
        queryClient,
        patch.paidByPatientId,
        creditAmount
      );
    }
  }
  const optimisticPaymentIds = patch
    ? patch.entries.map((entry) => entry.optimisticPaymentId)
    : [];
  let statSnapshot: StatOptimisticSnapshot | null = null;
  if (patch) {
    const invoice = getCachedInvoiceById(queryClient, invoiceId);
    const resourceDentistId = invoice
      ? resolveResourceDentistId(invoice)
      : null;
    if (invoice && resourceDentistId) {
      const firstEntry = patch.entries[0];
      const receivedAtMs = firstEntry?.receivedAt
        ? Date.parse(firstEntry.receivedAt)
        : Date.parse(nowIso);
      const paymentAmount = getTotalPaymentAmount(patch.entries);
      const totalAmount = parseAmount(invoice.totalAmount) ?? 0;
      const nextPaidAmount = parseAmount(invoice.paidAmount) ?? 0;
      const previousPaidAmount =
        invoiceBeforePayment !== undefined
          ? (parseAmount(invoiceBeforePayment.paidAmount) ?? 0)
          : Math.max(0, nextPaidAmount - paymentAmount);
      statSnapshot = applyInvoiceStatImpacts(
        queryClient,
        collectInvoicePaymentAddStatImpacts({
          resourceDentistId,
          commissionRate: getInvoiceCommissionRate(invoice),
          patientId: patch.paidByPatientId,
          familyId: resolveInvoicePatientFamilyId(
            queryClient,
            patch.paidByPatientId
          ),
          paymentAmount,
          receivedAtMs: Number.isFinite(receivedAtMs)
            ? receivedAtMs
            : Date.now(),
          totalAmount,
          previousPaidAmount,
          nextPaidAmount
        })
      );
    }
  }
  const rollbackBillingCaches = () => {
    for (const snapshot of snapshots.reverse()) {
      queryClient.setQueryData(snapshot.queryKey, snapshot.data);
    }
    patientBalanceRollback?.();
  };

  return {
    optimisticPaymentIds,
    rollback: statSnapshot
      ? mergeStatSnapshotIntoRollback(rollbackBillingCaches, statSnapshot)
      : rollbackBillingCaches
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
  return (
    status === 'draft' || status === 'scheduled' || status === 'completed'
  );
}

export function mergeVisitWithCachedInvoiceLink(
  cachedVisit:
    | Pick<
        VisitResponse,
        'invoiceId' | 'invoiceStatus' | 'invoicePaidAmount'
      >
    | null
    | undefined,
  visit: VisitResponse
): VisitResponse {
  if (!cachedVisit?.invoiceId || visit.invoiceId) {
    return visit;
  }

  return {
    ...visit,
    invoiceId: cachedVisit.invoiceId,
    invoiceStatus: cachedVisit.invoiceStatus ?? visit.invoiceStatus,
    invoicePaidAmount:
      cachedVisit.invoicePaidAmount ?? visit.invoicePaidAmount
  };
}

function buildVisitForOptimisticInvoiceUpsert(
  queryClient: QueryClient,
  snapshot: VisitInvoiceBillingSnapshot,
  expandedVisit: VisitResponse
): VisitResponse {
  const cachedVisit = getCachedVisitById(queryClient, snapshot.id);
  let visit: VisitResponse = cachedVisit
    ? { ...cachedVisit, ...expandedVisit }
    : expandedVisit;

  visit = mergeVisitWithCachedInvoiceLink(cachedVisit, visit);

  const totalAmount = parseAmount(snapshot.totalPrice) ?? 0;
  const paidAmount = parseAmount(snapshot.invoicePaidAmount ?? 0) ?? 0;

  return {
    ...visit,
    invoiceId: snapshot.invoiceId,
    totalPrice: snapshot.totalPrice,
    invoicePaidAmount: snapshot.invoicePaidAmount,
    invoiceStatus: snapshot.invoiceId
      ? (mapLegacyInvoiceStatus({ totalAmount, paidAmount }) ??
        snapshot.invoiceStatus)
      : snapshot.invoiceStatus,
    treatmentPlanId: snapshot.treatmentPlanId,
    status: snapshot.status
  };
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
    invoiceId: snapshot.invoiceId ?? visit.invoiceId,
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

function getCachedVisitById(
  queryClient: QueryClient,
  visitId: string
): VisitResponse | null {
  const detailKey = ['convexQuery', VISIT_DETAIL_QUERY_NAME, visitId] as const;
  const detail = queryClient.getQueryData<VisitResponse>(detailKey);
  if (detail) {
    return detail;
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => query.queryKey[1] === VISIT_LIST_QUERY_NAME
  });

  for (const query of queries) {
    const list = queryClient.getQueryData<VisitListResponse>(query.queryKey);
    const visit = list?.data.find((item) => item.id === visitId);
    if (visit) {
      return visit;
    }
  }

  return null;
}

function getCachedTreatmentPlanById(
  queryClient: QueryClient,
  treatmentPlanId: string
): TreatmentPlanListItem | null {
  const detailKey = [
    'convexQuery',
    TREATMENT_PLAN_DETAIL_QUERY_NAME,
    treatmentPlanId
  ] as const;
  const detail = queryClient.getQueryData<TreatmentPlanResponse>(detailKey);
  if (detail) {
    return detail;
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => query.queryKey[1] === TREATMENT_PLAN_LIST_QUERY_NAME
  });

  for (const query of queries) {
    const list = queryClient.getQueryData<TreatmentPlansListResponse>(
      query.queryKey
    );
    const plan = list?.data.find((item) => item.id === treatmentPlanId);
    if (plan) {
      return plan;
    }
  }

  return null;
}

function collectCachedPlanVisitBillingSnapshots(
  queryClient: QueryClient,
  treatmentPlanId: string
): VisitInvoiceBillingSnapshot[] {
  const byId = new Map<string, VisitInvoiceBillingSnapshot>();

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      query.queryKey[0] === 'convexQuery' &&
      (query.queryKey[1] === VISIT_LIST_QUERY_NAME ||
        query.queryKey[1] === VISIT_DETAIL_QUERY_NAME)
  });

  for (const query of queries) {
    if (query.queryKey[1] === VISIT_LIST_QUERY_NAME) {
      const list = queryClient.getQueryData<VisitListResponse>(query.queryKey);
      for (const visit of list?.data ?? []) {
        if (visit.treatmentPlanId === treatmentPlanId) {
          byId.set(visit.id, visit);
        }
      }
      continue;
    }

    const visit = queryClient.getQueryData<VisitResponse>(query.queryKey);
    if (visit?.treatmentPlanId === treatmentPlanId) {
      byId.set(visit.id, visit);
    }
  }

  const plan = getCachedTreatmentPlanById(queryClient, treatmentPlanId);
  for (const summary of plan?.visits ?? []) {
    if (byId.has(summary.id)) {
      continue;
    }

    const cachedVisit = getCachedVisitById(queryClient, summary.id);
    if (cachedVisit?.treatmentPlanId === treatmentPlanId) {
      byId.set(cachedVisit.id, cachedVisit);
    }
  }

  return Array.from(byId.values());
}

function toVisitInvoiceBillingSnapshot(
  visit: Pick<
    VisitResponse,
    | 'id'
    | 'invoiceId'
    | 'totalPrice'
    | 'invoicePaidAmount'
    | 'invoiceStatus'
    | 'treatmentPlanId'
    | 'status'
  >
): VisitInvoiceBillingSnapshot {
  return {
    id: visit.id,
    invoiceId: visit.invoiceId,
    totalPrice: visit.totalPrice,
    invoicePaidAmount: visit.invoicePaidAmount,
    invoiceStatus: visit.invoiceStatus,
    treatmentPlanId: visit.treatmentPlanId,
    status: visit.status
  };
}

function patchVisitInPaymentCaches(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  visit: VisitResponse
): void {
  runVisitPaymentCacheUpdates(
    queryClient,
    snapshots,
    (previous, _args, queryName) => {
      if (queryName === VISIT_DETAIL_QUERY_NAME) {
        const current = previous as VisitResponse | undefined;

        return current?.id === visit.id ? visit : current;
      }
      if (queryName === VISIT_LIST_QUERY_NAME) {
        return mapPaginatedList<VisitResponse, VisitListResponse>(
          previous as VisitListResponse | undefined,
          (row) => (row.id === visit.id ? visit : row)
        );
      }

      return mapCachedArray(
        previous as DashboardTodayVisitsResponse | undefined,
        (row) =>
          row.id === visit.id
            ? applyVisitBillingSnapshotToDashboardTodayVisit(row, visit)
            : row
      );
    }
  );
}

export function ensureOptimisticInvoiceLinksForVisits(
  queryClient: QueryClient,
  visits: VisitResponse[]
): VisitInvoiceBillingSnapshot[] {
  const snapshots: VisitInvoiceBillingSnapshot[] = [];

  for (const inputVisit of visits) {
    const cachedVisit = getCachedVisitById(queryClient, inputVisit.id);
    let visit: VisitResponse = cachedVisit
      ? mergeVisitWithCachedInvoiceLink(cachedVisit, {
          ...cachedVisit,
          ...inputVisit
        })
      : inputVisit;

    if (!visit.invoiceId) {
      if (visit.treatmentPlanId) {
        const planInvoiceFields = resolvePlanInvoiceFieldsForVisit(
          queryClient,
          visit.treatmentPlanId
        );
        if (planInvoiceFields?.invoiceId) {
          visit = { ...visit, ...planInvoiceFields };
        }
      } else {
        visit = {
          ...visit,
          invoiceId: createOptimisticInvoiceId(),
          invoiceStatus: 'pending',
          invoicePaidAmount: 0
        };
      }

      if (visit.invoiceId) {
        patchVisitInPaymentCaches(queryClient, [], visit);
      }
    }

    if (visit.invoiceId) {
      upsertOptimisticInvoiceCachesForVisit(queryClient, visit);
    }

    snapshots.push(toVisitInvoiceBillingSnapshot(visit));
  }

  return snapshots;
}

export interface PaymentInvoiceCacheSource {
  invoiceId?: string | null;
  treatmentPlanId?: string | null;
}

export function getPaymentInvoiceFromCache(
  queryClient: QueryClient,
  source: PaymentInvoiceCacheSource
): InvoiceResponse | InvoiceListItem | null {
  let invoiceId = source.invoiceId ?? null;

  if (source.treatmentPlanId) {
    const plan = getCachedTreatmentPlanById(
      queryClient,
      source.treatmentPlanId
    );
    const planInvoiceId = plan?.invoice?.id ?? null;
    if (planInvoiceId) {
      invoiceId = planInvoiceId;
    }
  }

  if (!invoiceId) {
    return null;
  }

  const detail = getCachedInvoiceById(queryClient, invoiceId);
  if (detail) {
    return detail;
  }

  const listItem = findCachedInvoiceListItem(queryClient, invoiceId);
  if (listItem) {
    return listItem;
  }

  if (isOptimisticInvoiceId(invoiceId)) {
    const queries = queryClient.getQueryCache().findAll({
      predicate: (query) => query.queryKey[1] === VISIT_LIST_QUERY_NAME
    });

    for (const query of queries) {
      const list = queryClient.getQueryData<VisitListResponse>(query.queryKey);
      const visit = list?.data.find((item) => item.invoiceId === invoiceId);
      if (visit) {
        return buildOptimisticInvoiceListItemFromVisit(
          queryClient,
          visit,
          null
        );
      }
    }

    if (source.treatmentPlanId) {
      const plan = getCachedTreatmentPlanById(
        queryClient,
        source.treatmentPlanId
      );
      if (plan?.invoice?.id === invoiceId) {
        return buildOptimisticInvoiceListItemFromPlan(plan, null);
      }
    }
  }

  return null;
}

export function collectBillingSnapshotsForVisit(
  queryClient: QueryClient,
  visit: VisitInvoiceBillingSnapshot
): VisitInvoiceBillingSnapshot[] {
  if (!visit.treatmentPlanId) {
    return [visit];
  }

  const merged = new Map(
    collectCachedPlanVisitBillingSnapshots(
      queryClient,
      visit.treatmentPlanId
    ).map((item) => [item.id, item])
  );
  merged.set(visit.id, visit);

  return Array.from(merged.values());
}

function findCachedInvoiceListItem(
  queryClient: QueryClient,
  invoiceId: string
): InvoiceListItem | null {
  if (canUseInvoiceDetailQueryKey(invoiceId)) {
    const detail = queryClient.getQueryData<InvoiceResponse>(
      invoiceQueries.detail(invoiceId).queryKey
    );
    if (detail) {
      return detail;
    }
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => query.queryKey[1] === INVOICE_LIST_QUERY_NAME
  });

  for (const query of queries) {
    const list = queryClient.getQueryData<InvoiceListResponse>(query.queryKey);
    const invoice = list?.data.find((item) => item.id === invoiceId);
    if (invoice) {
      return invoice;
    }
  }

  return null;
}

function buildOptimisticInvoiceListItemFromVisit(
  queryClient: QueryClient,
  visit: VisitResponse,
  template: InvoiceListItem | null
): InvoiceListItem {
  const totalAmount = toAmountString(parseAmount(visit.totalPrice) ?? 0);
  const paidAmount = toAmountString(
    parseAmount(visit.invoicePaidAmount ?? 0) ?? 0
  );
  const totalNum = parseAmount(visit.totalPrice) ?? 0;
  const paidNum = parseAmount(visit.invoicePaidAmount ?? 0) ?? 0;
  const cachedPatient = queryClient.getQueryData<PatientResponse>(
    patientQueries.detail(visit.patientId).queryKey
  );
  const patientName =
    visit.patientName.trim() || cachedPatient?.fullName?.trim() || '-';
  const patient =
    template?.patient ??
    (cachedPatient
      ? {
          id: cachedPatient.id,
          customId: cachedPatient.customId,
          fullName: cachedPatient.fullName,
          photoUrl: cachedPatient.photoUrl
        }
      : {
          id: visit.patientId,
          fullName: patientName
        });

  return {
    id: visit.invoiceId!,
    invoiceNumber: template?.invoiceNumber ?? '-',
    patientId: visit.patientId,
    dentistId: visit.dentistId,
    organizationId: visit.organizationId,
    visitId: visit.treatmentPlanId ? null : visit.id,
    treatmentPlanId: visit.treatmentPlanId,
    title: visit.title ?? template?.title ?? 'Visit invoice',
    totalAmount,
    paidAmount,
    balance: toAmountString(Math.max(0, totalNum - paidNum)),
    status:
      mapLegacyInvoiceStatus({ totalAmount: totalNum, paidAmount: paidNum }) ??
      visit.invoiceStatus ??
      'pending',
    billingTargetType: visit.treatmentPlanId ? 'treatment_plan' : 'visit',
    patient,
    billingPatient: template?.billingPatient ?? patient,
    familyHeadPatient: template?.familyHeadPatient ?? null,
    billingPatientOverrideId: template?.billingPatientOverrideId ?? null,
    branchName: template?.branchName ?? null,
    dentistName: visit.dentistName || template?.dentistName || '-',
    hasTreatments: totalNum > 0,
    treatmentCount: template?.treatmentCount ?? (totalNum > 0 ? 1 : 0),
    paymentCount: template?.paymentCount ?? (paidNum > 0 ? 1 : 0),
    visitDetails: template?.visitDetails ?? null,
    visit: visit.treatmentPlanId
      ? null
      : (template?.visit ?? {
          id: visit.id,
          title: visit.title,
          dentistId: visit.dentistId,
          dentistName: visit.dentistName,
          commissionRate: template?.visit?.commissionRate,
          startTime: visit.scheduledAt,
          scheduledAt: visit.scheduledAt,
          branchName: null,
          notes: visit.notes
        }),
    treatmentPlan: visit.treatmentPlanId
      ? (template?.treatmentPlan ?? {
          id: visit.treatmentPlanId,
          title: null
        })
      : null,
    visits: template?.visits ?? [],
    treatments: template?.treatments ?? [],
    payments: template?.payments ?? [],
    totalDurationMinutes: template?.totalDurationMinutes ?? 0,
    createdAt: visit.createdAt,
    updatedAt: visit.updatedAt
  } as InvoiceListItem;
}

function buildOptimisticInvoiceListItemFromPlan(
  plan: TreatmentPlanListItem,
  template: InvoiceListItem | null
): InvoiceListItem | null {
  if (!plan.invoice) {
    return null;
  }

  const primaryVisit = plan.visits[0];
  const invoice = plan.invoice;
  const totalNum = parseAmount(invoice.totalAmount) ?? 0;
  const paidNum = parseAmount(invoice.paidAmount) ?? 0;

  return {
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    patientId: plan.patientId,
    dentistId: primaryVisit?.dentistId ?? template?.dentistId ?? '',
    organizationId: plan.organizationId,
    visitId: null,
    treatmentPlanId: plan.id,
    title: plan.title || template?.title || 'Treatment plan invoice',
    totalAmount: invoice.totalAmount,
    paidAmount: invoice.paidAmount,
    balance: invoice.balance,
    status: invoice.status,
    billingTargetType: 'treatment_plan',
    patient: template?.patient ?? {
      id: plan.patientId,
      fullName: template?.patient?.fullName ?? '-'
    },
    billingPatient: template?.billingPatient ?? {
      id: plan.patientId,
      fullName: template?.patient?.fullName ?? '-'
    },
    familyHeadPatient: template?.familyHeadPatient ?? null,
    billingPatientOverrideId: template?.billingPatientOverrideId ?? null,
    branchName: template?.branchName ?? primaryVisit?.branchName ?? null,
    dentistName: primaryVisit?.dentistName ?? template?.dentistName ?? '-',
    hasTreatments: totalNum > 0,
    treatmentCount: template?.treatmentCount ?? (totalNum > 0 ? 1 : 0),
    paymentCount: template?.paymentCount ?? (paidNum > 0 ? 1 : 0),
    visitDetails: template?.visitDetails ?? null,
    visit: template?.visit ?? null,
    treatmentPlan: {
      id: plan.id,
      title: plan.title || null
    },
    visits: template?.visits ?? [],
    treatments: template?.treatments ?? [],
    payments: template?.payments ?? [],
    totalDurationMinutes: template?.totalDurationMinutes ?? 0,
    createdAt: invoice.createdAt,
    updatedAt: invoice.updatedAt
  } as InvoiceListItem;
}

type InvoiceListQueryArgs = GetInvoicesQueryParams;

function getInvoiceListArgs(
  args: Record<string, unknown> | null
): InvoiceListQueryArgs {
  return (args as InvoiceListQueryArgs | null) ?? {};
}

function isExplicitlyPagedInvoiceList(args: InvoiceListQueryArgs): boolean {
  return args.page !== undefined || args.limit !== undefined;
}

function canInsertMissingInvoice(args: InvoiceListQueryArgs): boolean {
  return !isExplicitlyPagedInvoiceList(args) || (args.page ?? 1) <= 1;
}

function matchesInvoiceListArgs(
  invoice: InvoiceListItem,
  args: InvoiceListQueryArgs
): boolean {
  if (args.patientId && invoice.patientId !== args.patientId) {
    return false;
  }

  return matchesInvoiceListStatus(invoice, args);
}

function parseInvoiceListTimestamp(value: string | undefined): number {
  if (!value) {
    return 0;
  }

  const parsed = Date.parse(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

function compareInvoiceListItems(
  left: InvoiceListItem,
  right: InvoiceListItem,
  sortBy: InvoiceListQueryArgs['sortBy'],
  sortOrder: NonNullable<InvoiceListQueryArgs['sortOrder']> | 'desc'
): number {
  const order = sortOrder ?? 'desc';
  let comparison: number;

  switch (sortBy) {
    case 'invoiceNumber':
      comparison = String(left.invoiceNumber).localeCompare(
        String(right.invoiceNumber),
        undefined,
        { numeric: true }
      );
      break;
    case 'totalAmount':
      comparison =
        (parseAmount(left.totalAmount) ?? 0) -
        (parseAmount(right.totalAmount) ?? 0);
      break;
    case 'balance':
      comparison =
        (parseAmount(left.balance) ?? 0) - (parseAmount(right.balance) ?? 0);
      break;
    case 'status':
      comparison = left.status.localeCompare(right.status);
      break;
    case 'patientName':
    case 'dentistName':
    case 'branchName':
    case 'createdAt':
    default:
      comparison =
        parseInvoiceListTimestamp(left.createdAt) -
        parseInvoiceListTimestamp(right.createdAt);
      break;
  }

  return order === 'asc' ? comparison : -comparison;
}

function sortInvoiceListData(
  data: InvoiceListItem[],
  args: InvoiceListQueryArgs
): InvoiceListItem[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder = args.sortOrder ?? 'desc';

  return [...data].sort((left, right) =>
    compareInvoiceListItems(left, right, sortBy, sortOrder)
  );
}

function buildInvoiceListMeta(
  previous: InvoiceListResponse['meta'],
  total: number,
  args: InvoiceListQueryArgs
): InvoiceListResponse['meta'] {
  const page = previous.page;
  const limit = isExplicitlyPagedInvoiceList(args)
    ? previous.limit
    : Math.max(total, 1);
  const totalPages = Math.max(Math.ceil(total / limit), 1);

  return {
    ...previous,
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
}

function mergeInvoiceIntoList(
  previous: InvoiceListResponse | undefined,
  invoice: InvoiceListItem,
  args: InvoiceListQueryArgs
): InvoiceListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.data.findIndex(
    (item) => item.id === invoice.id
  );
  const shouldInclude = matchesInvoiceListArgs(invoice, args);

  if (!shouldInclude) {
    if (existingIndex === -1) {
      return previous;
    }

    return {
      ...previous,
      data: previous.data.filter((item) => item.id !== invoice.id),
      meta: updateMetaTotal(previous.meta, -1) as InvoiceListResponse['meta']
    };
  }

  if (existingIndex === -1 && !canInsertMissingInvoice(args)) {
    return previous;
  }

  const mergedData =
    existingIndex === -1
      ? [...previous.data, invoice]
      : previous.data.map((item) => (item.id === invoice.id ? invoice : item));
  let data = sortInvoiceListData(mergedData, args);
  const total =
    existingIndex === -1 ? previous.meta.total + 1 : previous.meta.total;

  if (isExplicitlyPagedInvoiceList(args) && data.length > previous.meta.limit) {
    data = data.slice(0, previous.meta.limit);
  }

  return {
    data,
    meta: buildInvoiceListMeta(previous.meta, total, args)
  };
}

function syncOptimisticInvoiceListItemToCache(
  queryClient: QueryClient,
  item: InvoiceListItem
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      query.queryKey[0] === 'convexQuery' &&
      query.queryKey[1] === INVOICE_LIST_QUERY_NAME
  });

  for (const query of queries) {
    const args = getInvoiceListArgs(
      isRecord(query.queryKey[2]) ? query.queryKey[2] : null
    );

    queryClient.setQueryData<InvoiceListResponse>(query.queryKey, (previous) =>
      mergeInvoiceIntoList(previous, item, args)
    );
  }
}

export function upsertOptimisticInvoiceCachesForVisit(
  queryClient: QueryClient,
  visit: VisitResponse
): void {
  if (!visit.invoiceId) {
    return;
  }

  const item = buildOptimisticInvoiceListItemFromVisit(
    queryClient,
    visit,
    findCachedInvoiceListItem(queryClient, visit.invoiceId)
  );

  if (canUseInvoiceDetailQueryKey(visit.invoiceId)) {
    const totalAmount = parseAmount(visit.totalPrice) ?? 0;
    queryClient.setQueryData(
      invoiceQueries.detail(visit.invoiceId).queryKey,
      (previous) => {
        if (!previous) {
          return {
            ...item,
            payments: item.payments ?? []
          } as InvoiceResponse;
        }

        return applyTotalAmountToInvoice(
          previous as InvoiceWithPayments,
          totalAmount
        ) as InvoiceResponse;
      }
    );
  }
  syncOptimisticInvoiceListItemToCache(queryClient, item);
}

export function upsertOptimisticInvoiceCachesForTreatmentPlan(
  queryClient: QueryClient,
  plan: TreatmentPlanListItem
): void {
  if (!plan.invoice) {
    return;
  }

  const item = buildOptimisticInvoiceListItemFromPlan(
    plan,
    findCachedInvoiceListItem(queryClient, plan.invoice.id)
  );
  if (!item) {
    return;
  }

  if (canUseInvoiceDetailQueryKey(plan.invoice.id)) {
    queryClient.setQueryData(
      invoiceQueries.detail(plan.invoice.id).queryKey,
      (previous) =>
        previous ??
        ({ ...item, payments: item.payments ?? [] } as InvoiceResponse)
    );
  }
  syncOptimisticInvoiceListItemToCache(queryClient, item);
}

export function resolvePlanInvoiceFieldsForVisit(
  queryClient: QueryClient,
  treatmentPlanId: string
): Pick<
  VisitResponse,
  'invoiceId' | 'invoiceStatus' | 'invoicePaidAmount'
> | null {
  const plan = getCachedTreatmentPlanById(queryClient, treatmentPlanId);
  if (!plan?.invoice) {
    return null;
  }

  return {
    invoiceId: plan.invoice.id,
    invoiceStatus: plan.invoice.status,
    invoicePaidAmount: parseAmount(plan.invoice.paidAmount)
  };
}

export function syncCrossEntityBillingFromVisits(
  queryClient: QueryClient,
  visits: VisitInvoiceBillingSnapshot[]
): StatOptimisticSnapshot | null {
  if (visits.length === 0) {
    return null;
  }

  const expandedVisits = visits.map((snapshot) => {
    const cachedVisit = getCachedVisitById(queryClient, snapshot.id);

    if (!cachedVisit) {
      return snapshot as VisitResponse;
    }

    return mergeVisitWithCachedInvoiceLink(cachedVisit, {
      ...cachedVisit,
      ...snapshot
    });
  });
  const expandedVisitsById = new Map(
    expandedVisits.map((visit) => [visit.id, visit])
  );

  const outstandingBefore = new Map<
    string,
    {
      totalAmount: number;
      paidAmount: number;
      resourceDentistId: string;
      commissionRate: number | null;
      patientId: string;
      familyId: string | null;
    }
  >();

  for (const [invoiceId, before] of captureInvoiceBillingBeforeState(
    queryClient,
    expandedVisits
  )) {
    outstandingBefore.set(invoiceId, {
      totalAmount: before.totalAmount,
      paidAmount: before.paidAmount,
      resourceDentistId: before.resourceDentistId,
      commissionRate: before.commissionRate,
      patientId: before.patientId,
      familyId: before.familyId
    });
  }

  const linkedVisits = ensureOptimisticInvoiceLinksForVisits(
    queryClient,
    expandedVisits
  );

  for (const snapshot of linkedVisits) {
    if (!snapshot.invoiceId || outstandingBefore.has(snapshot.invoiceId)) {
      continue;
    }

    const expandedVisit = expandedVisitsById.get(snapshot.id);
    if (!expandedVisit) {
      continue;
    }

    const invoice = resolveCachedInvoiceForOutstandingChange(
      queryClient,
      snapshot.invoiceId
    );
    const resourceDentistId = invoice
      ? resolveResourceDentistId(invoice)
      : expandedVisit.dentistId;
    if (!resourceDentistId) {
      continue;
    }

    outstandingBefore.set(snapshot.invoiceId, {
      totalAmount: 0,
      paidAmount: 0,
      resourceDentistId,
      commissionRate: invoice ? getInvoiceCommissionRate(invoice) : null,
      patientId: expandedVisit.patientId,
      familyId: resolveInvoicePatientFamilyId(
        queryClient,
        expandedVisit.patientId
      )
    });
  }

  syncVisitBillingTotalsToInvoiceCaches(queryClient, linkedVisits);

  const statImpacts: StatImpact[] = [];
  for (const [invoiceId, before] of outstandingBefore) {
    statImpacts.push(
      ...collectOutstandingChangeImpactsForInvoice(
        queryClient,
        invoiceId,
        before
      )
    );
  }

  const seenInvoiceIds = new Set<string>();
  for (const snapshot of linkedVisits) {
    if (!snapshot.invoiceId || seenInvoiceIds.has(snapshot.invoiceId)) {
      continue;
    }
    seenInvoiceIds.add(snapshot.invoiceId);
    const expandedVisit = expandedVisitsById.get(snapshot.id);
    if (!expandedVisit) {
      continue;
    }
    upsertOptimisticInvoiceCachesForVisit(
      queryClient,
      buildVisitForOptimisticInvoiceUpsert(
        queryClient,
        snapshot,
        expandedVisit
      )
    );
  }

  return applyInvoiceStatImpacts(queryClient, statImpacts);
}

export function applyOptimisticVisitDeleteBilling(
  queryClient: QueryClient,
  visitId: string
): OptimisticInvoiceMutationSnapshot {
  const visit = getCachedVisitById(queryClient, visitId);
  if (!visit?.invoiceId) {
    return { rollback: () => undefined };
  }

  if (!visit.treatmentPlanId) {
    return applyOptimisticInvoiceDelete(queryClient, visit.invoiceId);
  }

  const remainingVisits = collectCachedPlanVisitBillingSnapshots(
    queryClient,
    visit.treatmentPlanId
  ).filter((item) => item.id !== visitId);

  if (remainingVisits.length === 0) {
    return applyOptimisticInvoiceDelete(queryClient, visit.invoiceId);
  }

  const snapshots = takeCrossEntityBillingCacheSnapshots(queryClient);
  const statSnapshot = syncCrossEntityBillingFromVisits(
    queryClient,
    remainingVisits
  );
  const rollbackBillingCaches = () =>
    restoreQueryCacheSnapshots(queryClient, snapshots);

  return {
    rollback: statSnapshot
      ? mergeStatSnapshotIntoRollback(rollbackBillingCaches, statSnapshot)
      : rollbackBillingCaches
  };
}

export function applyOptimisticInvoiceCreate(
  queryClient: QueryClient,
  body: CreateInvoiceRequest
): OptimisticInvoiceMutationSnapshot {
  const optimisticInvoiceId = createOptimisticInvoiceId();
  const snapshots = takeCrossEntityBillingCacheSnapshots(queryClient);

  if (body.visitId) {
    const visit = getCachedVisitById(queryClient, body.visitId);
    if (visit) {
      const patchedVisit: VisitResponse = {
        ...visit,
        invoiceId: optimisticInvoiceId,
        invoiceStatus: 'pending',
        invoicePaidAmount: 0
      };
      runVisitPaymentCacheUpdates(
        queryClient,
        snapshots,
        (previous, _args, queryName) => {
          if (queryName === VISIT_DETAIL_QUERY_NAME) {
            const current = previous as VisitResponse | undefined;

            return current?.id === visit.id ? patchedVisit : current;
          }
          if (queryName === VISIT_LIST_QUERY_NAME) {
            return mapPaginatedList<VisitResponse, VisitListResponse>(
              previous as VisitListResponse | undefined,
              (row) => (row.id === visit.id ? patchedVisit : row)
            );
          }

          return mapCachedArray(
            previous as DashboardTodayVisitsResponse | undefined,
            (row) =>
              row.id === visit.id
                ? applyVisitBillingSnapshotToDashboardTodayVisit(
                    row,
                    patchedVisit
                  )
                : row
          );
        }
      );
      upsertOptimisticInvoiceCachesForVisit(queryClient, patchedVisit);
    }
  }

  if (body.treatmentPlanId) {
    const plan = getCachedTreatmentPlanById(queryClient, body.treatmentPlanId);
    if (plan) {
      const patchedPlan: TreatmentPlanListItem = {
        ...plan,
        invoice: {
          id: optimisticInvoiceId,
          invoiceNumber: '-',
          totalAmount: plan.invoice?.totalAmount ?? '0',
          paidAmount: plan.invoice?.paidAmount ?? '0',
          balance: plan.invoice?.balance ?? '0',
          status: plan.invoice?.status ?? 'pending',
          createdAt: plan.invoice?.createdAt ?? new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      };
      runTreatmentPlanPaymentCacheUpdates(
        queryClient,
        snapshots,
        (previous, queryName) => {
          if (queryName === TREATMENT_PLAN_DETAIL_QUERY_NAME) {
            const current = previous as TreatmentPlanListItem | undefined;

            return current?.id === plan.id ? patchedPlan : current;
          }

          return mapPaginatedList<
            TreatmentPlanListItem,
            TreatmentPlansListResponse
          >(previous as TreatmentPlansListResponse | undefined, (row) =>
            row.id === plan.id ? patchedPlan : row
          );
        }
      );
      upsertOptimisticInvoiceCachesForTreatmentPlan(queryClient, patchedPlan);
      syncCrossEntityBillingFromVisits(
        queryClient,
        collectCachedPlanVisitBillingSnapshots(queryClient, plan.id)
      );
    }
  }

  return {
    rollback: () => restoreQueryCacheSnapshots(queryClient, snapshots)
  };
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
  if (canUseInvoiceDetailQueryKey(invoiceId)) {
    queryClient.removeQueries({
      queryKey: invoiceQueries.detail(invoiceId).queryKey,
      exact: true
    });
  }
  removeEntityFromConvexListQueries<InvoiceListItem>(
    queryClient,
    INVOICE_LIST_QUERY_NAME,
    invoiceId
  );
}
