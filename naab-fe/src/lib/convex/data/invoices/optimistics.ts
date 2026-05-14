import { api as convexApi } from '@/lib/convex/api';
import {
  type QueryCacheSnapshot,
  createOptimisticId,
  isOptimisticId,
  isRecord,
  restoreQueryCacheSnapshots,
  setQueryDataWithSnapshot,
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots,
  updateMatchingConvexQueryDataWithSnapshots,
  updateMetaTotal
} from '@/lib/convex/cache-updates';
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
  InvoiceResponse,
  InvoiceStatus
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
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

export const OPTIMISTIC_INVOICE_ID_PREFIX = 'optimistic-invoice:';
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

export interface OptimisticInvoicePaymentSnapshot {
  optimisticPaymentIds: string[];
  rollback: () => void;
}

export interface OptimisticInvoiceMutationSnapshot {
  rollback: () => void;
}

export interface OptimisticInvoicePaymentMutationSnapshot extends OptimisticInvoiceMutationSnapshot {
  invoiceId: string | null;
  delta: number;
}

function parseAmount(value: number | string): number | null {
  const parsed =
    typeof value === 'number' ? value : Number.parseFloat(String(value));

  return Number.isFinite(parsed) ? parsed : null;
}

function toAmountString(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function getInvoiceStatus(
  totalAmount: number,
  paidAmount: number
): InvoiceStatus {
  if (totalAmount > 0 && paidAmount >= totalAmount) {
    return 'paid';
  }
  if (paidAmount > 0) {
    return 'partial';
  }

  return 'pending';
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
    case 'cash':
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
  if (invoice.patientId === paidByPatientId) {
    const name = invoice.patient?.fullName?.trim();
    if (name) {
      return name;
    }
  }
  const billingPatient = invoice.billingPatient;
  if (billingPatient?.id === paidByPatientId) {
    const name = billingPatient.fullName?.trim();
    if (name) {
      return name;
    }
  }
  const familyHeadPatient = invoice.familyHeadPatient;
  if (familyHeadPatient?.id === paidByPatientId) {
    const name = familyHeadPatient.fullName?.trim();
    if (name) {
      return name;
    }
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

function applyPaymentTotals<TInvoice extends InvoiceWithPayments>(
  invoice: TInvoice,
  amount: number
): TInvoice {
  return applyPaymentDeltaToInvoiceTotals(invoice, amount);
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
    status: getInvoiceStatus(totalAmount, paidAmount)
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

  const withTotals = applyPaymentTotals(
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
    if (!paymentId) {
      return payment;
    }

    didChange = true;

    return {
      ...payment,
      id: paymentId as InvoicePayment['id']
    };
  });

  return didChange
    ? {
        ...invoice,
        payments
      }
    : invoice;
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
  if (!payment) {
    return null;
  }

  const previousAmount = parseAmount(payment.amount);
  if (previousAmount === null) {
    return null;
  }

  const delta = amount - previousAmount;
  const withTotals = applyPaymentDeltaToInvoiceTotals(invoice, delta);

  return {
    invoice: {
      ...withTotals,
      payments: invoice.payments.map((item) =>
        item.id === paymentId
          ? {
              ...item,
              amount: toAmountString(amount)
            }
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
  if (!payment) {
    return null;
  }

  const amount = parseAmount(payment.amount);
  if (amount === null) {
    return null;
  }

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
  if (!isRecord(args) || typeof args.status !== 'string') {
    return true;
  }

  return invoice.status === args.status;
}

function applyPaymentToInvoiceList(
  previous: InvoiceListResponse | undefined,
  patch: InvoicePaymentPatch,
  nowIso: string,
  args: unknown
): InvoiceListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.data.findIndex(
    (invoice) => invoice.id === patch.invoiceId
  );
  if (existingIndex === -1) {
    return previous;
  }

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

function replaceOptimisticIdsInInvoiceList(
  previous: InvoiceListResponse | undefined,
  optimisticPaymentIds: string[],
  paymentIds: string[]
): InvoiceListResponse | undefined {
  if (!previous) {
    return previous;
  }

  let didChange = false;
  const data = previous.data.map((invoice) => {
    const next = replaceOptimisticPaymentIdsInInvoice(
      invoice,
      optimisticPaymentIds,
      paymentIds
    );
    if (next !== invoice) {
      didChange = true;
    }

    return next;
  });

  return didChange ? { ...previous, data } : previous;
}

function applyConfirmedPaymentAmountToInvoiceList(
  previous: InvoiceListResponse | undefined,
  paymentId: string,
  amount: number,
  args: unknown,
  onUpdate: (update: ConfirmedPaymentCacheUpdate) => void
): InvoiceListResponse | undefined {
  if (!previous) {
    return previous;
  }

  let didChange = false;
  let removedCount = 0;
  const data = previous.data.flatMap((invoice) => {
    const result = applyConfirmedPaymentAmountToInvoice(
      invoice,
      paymentId,
      amount
    );
    if (!result) {
      return [invoice];
    }

    didChange = true;
    onUpdate({ invoiceId: invoice.id, delta: result.delta });

    if (!matchesInvoiceListStatus(result.invoice, args)) {
      removedCount += 1;

      return [];
    }

    return [result.invoice];
  });

  return didChange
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

function applyConfirmedPaymentDeletionToInvoiceList(
  previous: InvoiceListResponse | undefined,
  paymentId: string,
  args: unknown,
  onUpdate: (update: ConfirmedPaymentCacheUpdate) => void
): InvoiceListResponse | undefined {
  if (!previous) {
    return previous;
  }

  let didChange = false;
  let removedCount = 0;
  const data = previous.data.flatMap((invoice) => {
    const result = applyConfirmedPaymentDeletionToInvoice(invoice, paymentId);
    if (!result) {
      return [invoice];
    }

    didChange = true;
    onUpdate({ invoiceId: invoice.id, delta: result.delta });

    if (!matchesInvoiceListStatus(result.invoice, args)) {
      removedCount += 1;

      return [];
    }

    return [result.invoice];
  });

  return didChange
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

function applyPaymentDeltaToVisit<
  TVisit extends VisitResponse | DashboardTodayVisit
>(visit: TVisit, invoiceId: string, delta: number): TVisit {
  if (visit.invoiceId !== invoiceId) {
    return visit;
  }

  const totalAmount = parseAmount(visit.totalPrice) ?? 0;
  const currentPaidAmount = parseAmount(visit.invoicePaidAmount ?? 0) ?? 0;
  const paidAmount = Math.min(
    totalAmount,
    Math.max(0, currentPaidAmount + delta)
  );

  return {
    ...visit,
    invoicePaidAmount: paidAmount,
    invoiceStatus: getInvoiceStatus(totalAmount, paidAmount)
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
    if (!visit.invoiceId) {
      return (parseAmount(visit.totalPrice) ?? 0) > 0;
    }

    return visit.invoiceStatus !== 'paid';
  }

  return true;
}

function applyPaymentToVisitList(
  previous: VisitListResponse | undefined,
  patch: InvoicePaymentPatch,
  args: GetVisitsQueryParams
): VisitListResponse | undefined {
  if (!previous) {
    return previous;
  }

  let didChange = false;
  let removedCount = 0;
  const data = previous.data.flatMap((visit) => {
    const next = applyPaymentToVisit(visit, patch);
    if (next === visit) {
      return [visit];
    }

    didChange = true;
    if (!matchesVisitListInvoiceFilters(next, args)) {
      removedCount += 1;

      return [];
    }

    return [next];
  });

  return didChange
    ? {
        ...previous,
        data,
        meta: updateMetaTotal(
          previous.meta,
          -removedCount
        ) as VisitListResponse['meta']
      }
    : previous;
}

function applyPaymentToDashboardTodayVisits(
  previous: DashboardTodayVisitsResponse | undefined,
  patch: InvoicePaymentPatch
): DashboardTodayVisitsResponse | undefined {
  if (!previous) {
    return previous;
  }

  let didChange = false;
  const data = previous.map((visit) => {
    const next = applyPaymentToVisit(visit, patch);
    if (next !== visit) {
      didChange = true;
    }

    return next;
  });

  return didChange ? data : previous;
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

function applyPaymentDeltaToTreatmentPlanInvoice<
  TPlan extends TreatmentPlanListItem | TreatmentPlanResponse
>(plan: TPlan, invoiceId: string, delta: number): TPlan {
  if (!plan.invoice || plan.invoice.id !== invoiceId) {
    return plan;
  }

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
      status: getInvoiceStatus(totalAmount, paidAmount)
    }
  };
}

function applyPaymentToTreatmentPlanList(
  previous: TreatmentPlansListResponse | undefined,
  patch: InvoicePaymentPatch
): TreatmentPlansListResponse | undefined {
  if (!previous) {
    return previous;
  }

  let didChange = false;
  const data = previous.data.map((plan) => {
    const next = applyPaymentToTreatmentPlanInvoice(plan, patch);
    if (next !== plan) {
      didChange = true;
    }

    return next;
  });

  return didChange ? { ...previous, data } : previous;
}

function applyInvoiceSummaryToVisit<
  TVisit extends VisitResponse | DashboardTodayVisit
>(visit: TVisit, invoice: InvoiceResponse): TVisit {
  if (visit.invoiceId !== invoice.id) {
    return visit;
  }

  return {
    ...visit,
    invoicePaidAmount: invoice.paidAmount,
    invoiceStatus: invoice.status
  };
}

function applyInvoiceSummaryToTreatmentPlanInvoice<
  TPlan extends TreatmentPlanListItem | TreatmentPlanResponse
>(plan: TPlan, invoice: InvoiceResponse): TPlan {
  if (!plan.invoice || plan.invoice.id !== invoice.id) {
    return plan;
  }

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
  if (!previous) {
    return previous;
  }

  let removedCount = 0;
  const data = previous.data.filter((invoice) => {
    if (invoice.id !== invoiceId) {
      return true;
    }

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
  if (visit.invoiceId !== invoiceId) {
    return visit;
  }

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
  if (!previous) {
    return previous;
  }

  let didChange = false;
  let removedCount = 0;
  const data = previous.data.flatMap((visit) => {
    const next = clearInvoiceFromVisit(visit, invoiceId);
    if (next === visit) {
      return [visit];
    }

    didChange = true;
    if (!matchesVisitListInvoiceFilters(next, args)) {
      removedCount += 1;

      return [];
    }

    return [next];
  });

  return didChange
    ? {
        ...previous,
        data,
        meta: updateMetaTotal(
          previous.meta,
          -removedCount
        ) as VisitListResponse['meta']
      }
    : previous;
}

function clearInvoiceFromDashboardTodayVisits(
  previous: DashboardTodayVisitsResponse | undefined,
  invoiceId: string
): DashboardTodayVisitsResponse | undefined {
  if (!previous) {
    return previous;
  }

  let didChange = false;
  const data = previous.map((visit) => {
    const next = clearInvoiceFromVisit(visit, invoiceId);
    if (next !== visit) {
      didChange = true;
    }

    return next;
  });

  return didChange ? data : previous;
}

function clearInvoiceFromTreatmentPlan<
  TPlan extends TreatmentPlanListItem | TreatmentPlanResponse
>(plan: TPlan, invoiceId: string): TPlan {
  if (!plan.invoice || plan.invoice.id !== invoiceId) {
    return plan;
  }

  return {
    ...plan,
    invoice: null
  };
}

function clearInvoiceFromTreatmentPlanList(
  previous: TreatmentPlansListResponse | undefined,
  invoiceId: string
): TreatmentPlansListResponse | undefined {
  if (!previous) {
    return previous;
  }

  let didChange = false;
  const data = previous.data.map((plan) => {
    const next = clearInvoiceFromTreatmentPlan(plan, invoiceId);
    if (next !== plan) {
      didChange = true;
    }

    return next;
  });

  return didChange ? { ...previous, data } : previous;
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
  if (invoice.id !== invoiceId) {
    return invoice;
  }

  const billingPatient = getOptimisticBillingPatient(invoice, billingPatientId);
  if (!billingPatient) {
    return invoice;
  }

  return {
    ...invoice,
    billingPatient,
    billingPatientOverrideId:
      billingPatient.id === invoice.patient.id ? null : billingPatient.id
  };
}

function applyBillingPatientToInvoiceList(
  previous: InvoiceListResponse | undefined,
  invoiceId: string,
  billingPatientId: string | null
): InvoiceListResponse | undefined {
  if (!previous) {
    return previous;
  }

  let didChange = false;
  const data = previous.data.map((invoice) => {
    const next = applyBillingPatientToInvoice(
      invoice,
      invoiceId,
      billingPatientId
    );
    if (next !== invoice) {
      didChange = true;
    }

    return next;
  });

  return didChange ? { ...previous, data } : previous;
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
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    VisitListResponse | VisitResponse | DashboardTodayVisitsResponse
  >(
    queryClient,
    snapshots,
    VISIT_PAYMENT_QUERY_NAMES,
    (previous, args, _queryKey, queryName) => {
      if (queryName === VISIT_LIST_QUERY_NAME) {
        return applyPaymentToVisitList(
          previous as VisitListResponse | undefined,
          patch,
          (args as GetVisitsQueryParams | null) ?? {}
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
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    TreatmentPlansListResponse | TreatmentPlanResponse
  >(
    queryClient,
    snapshots,
    TREATMENT_PLAN_PAYMENT_QUERY_NAMES,
    (previous, _args, _queryKey, queryName) => {
      if (queryName === TREATMENT_PLAN_LIST_QUERY_NAME) {
        return applyPaymentToTreatmentPlanList(
          previous as TreatmentPlansListResponse | undefined,
          patch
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
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    VisitListResponse | VisitResponse | DashboardTodayVisitsResponse
  >(
    queryClient,
    snapshots,
    VISIT_PAYMENT_QUERY_NAMES,
    (previous, args, _queryKey, queryName) => {
      if (queryName === VISIT_LIST_QUERY_NAME) {
        const visitList = previous as VisitListResponse | undefined;
        if (!visitList) {
          return visitList;
        }

        const queryArgs = (args as GetVisitsQueryParams | null) ?? {};
        let didChange = false;
        let removedCount = 0;
        const data = visitList.data.flatMap((visit) => {
          const next = applyPaymentDeltaToVisit(
            visit,
            update.invoiceId,
            update.delta
          );
          if (next === visit) {
            return [visit];
          }

          didChange = true;
          if (!matchesVisitListInvoiceFilters(next, queryArgs)) {
            removedCount += 1;

            return [];
          }

          return [next];
        });

        return didChange
          ? {
              ...visitList,
              data,
              meta: updateMetaTotal(
                visitList.meta,
                -removedCount
              ) as VisitListResponse['meta']
            }
          : visitList;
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

      const todayVisits = previous as DashboardTodayVisitsResponse | undefined;
      if (!todayVisits) {
        return todayVisits;
      }

      let didChange = false;
      const data = todayVisits.map((visit) => {
        const next = applyPaymentDeltaToVisit(
          visit,
          update.invoiceId,
          update.delta
        );
        if (next !== visit) {
          didChange = true;
        }

        return next;
      });

      return didChange ? data : todayVisits;
    }
  );
}

function updateTreatmentPlanCachesWithPaymentDelta(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  update: ConfirmedPaymentCacheUpdate
): void {
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    TreatmentPlansListResponse | TreatmentPlanResponse
  >(
    queryClient,
    snapshots,
    TREATMENT_PLAN_PAYMENT_QUERY_NAMES,
    (previous, _args, _queryKey, queryName) => {
      if (queryName === TREATMENT_PLAN_LIST_QUERY_NAME) {
        const list = previous as TreatmentPlansListResponse | undefined;
        if (!list) {
          return list;
        }

        let didChange = false;
        const data = list.data.map((plan) => {
          const next = applyPaymentDeltaToTreatmentPlanInvoice(
            plan,
            update.invoiceId,
            update.delta
          );
          if (next !== plan) {
            didChange = true;
          }

          return next;
        });

        return didChange ? { ...list, data } : list;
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

function applyInvoicePaymentAmountToCaches(
  queryClient: QueryClient,
  paymentId: string,
  amount: number | string
): OptimisticInvoicePaymentMutationSnapshot {
  const parsedAmount = parseAmount(amount);
  const snapshots: QueryCacheSnapshot[] = [];
  if (parsedAmount === null || parsedAmount <= 0) {
    return createInvoicePaymentMutationSnapshot(queryClient, snapshots, null);
  }

  const paymentUpdateRef: { current: ConfirmedPaymentCacheUpdate | null } = {
    current: null
  };
  const captureUpdate = (update: ConfirmedPaymentCacheUpdate) => {
    paymentUpdateRef.current ??= update;
  };
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    InvoiceResponse | InvoiceListResponse
  >(
    queryClient,
    snapshots,
    INVOICE_PAYMENT_QUERY_NAMES,
    (previous, args, _queryKey, queryName) => {
      if (queryName === INVOICE_DETAIL_QUERY_NAME) {
        const invoice = previous as InvoiceResponse | undefined;
        if (!invoice) {
          return invoice;
        }

        const result = applyConfirmedPaymentAmountToInvoice(
          invoice,
          paymentId,
          parsedAmount
        );
        if (!result) {
          return invoice;
        }

        captureUpdate({ invoiceId: invoice.id, delta: result.delta });

        return result.invoice;
      }

      return applyConfirmedPaymentAmountToInvoiceList(
        previous as InvoiceListResponse | undefined,
        paymentId,
        parsedAmount,
        args,
        captureUpdate
      );
    }
  );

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

function applyInvoicePaymentDeletionToCaches(
  queryClient: QueryClient,
  paymentId: string
): OptimisticInvoicePaymentMutationSnapshot {
  const paymentUpdateRef: { current: ConfirmedPaymentCacheUpdate | null } = {
    current: null
  };
  const captureUpdate = (update: ConfirmedPaymentCacheUpdate) => {
    paymentUpdateRef.current ??= update;
  };
  const snapshots: QueryCacheSnapshot[] = [];
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    InvoiceResponse | InvoiceListResponse
  >(
    queryClient,
    snapshots,
    INVOICE_PAYMENT_QUERY_NAMES,
    (previous, args, _queryKey, queryName) => {
      if (queryName === INVOICE_DETAIL_QUERY_NAME) {
        const invoice = previous as InvoiceResponse | undefined;
        if (!invoice) {
          return invoice;
        }

        const result = applyConfirmedPaymentDeletionToInvoice(
          invoice,
          paymentId
        );
        if (!result) {
          return invoice;
        }

        captureUpdate({ invoiceId: invoice.id, delta: result.delta });

        return result.invoice;
      }

      return applyConfirmedPaymentDeletionToInvoiceList(
        previous as InvoiceListResponse | undefined,
        paymentId,
        args,
        captureUpdate
      );
    }
  );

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
  if (!body.paidByPatientId) {
    return null;
  }

  const amount = parseAmount(body.amount);
  if (amount === null || amount <= 0) {
    return null;
  }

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
  if (!body.paidByPatientId) {
    return null;
  }

  const entries = body.entries.flatMap((entry) => {
    const amount = parseAmount(entry.amount);
    if (amount === null || amount <= 0) {
      return [];
    }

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

  if (entries.length === 0) {
    return null;
  }

  return {
    invoiceId,
    paidByPatientId: body.paidByPatientId,
    entries
  };
}

export function applyOptimisticInvoiceDelete(
  queryClient: QueryClient,
  invoiceId: string
): OptimisticInvoiceMutationSnapshot {
  const snapshots: QueryCacheSnapshot[] = [];

  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    InvoiceResponse | InvoiceListResponse
  >(
    queryClient,
    snapshots,
    INVOICE_PAYMENT_QUERY_NAMES,
    (previous, _args, _queryKey, queryName) => {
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

  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    VisitListResponse | VisitResponse | DashboardTodayVisitsResponse
  >(
    queryClient,
    snapshots,
    VISIT_PAYMENT_QUERY_NAMES,
    (previous, args, _queryKey, queryName) => {
      if (queryName === VISIT_LIST_QUERY_NAME) {
        return clearInvoiceFromVisitList(
          previous as VisitListResponse | undefined,
          invoiceId,
          (args as GetVisitsQueryParams | null) ?? {}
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

  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    TreatmentPlansListResponse | TreatmentPlanResponse
  >(
    queryClient,
    snapshots,
    TREATMENT_PLAN_PAYMENT_QUERY_NAMES,
    (previous, _args, _queryKey, queryName) => {
      if (queryName === TREATMENT_PLAN_LIST_QUERY_NAME) {
        return clearInvoiceFromTreatmentPlanList(
          previous as TreatmentPlansListResponse | undefined,
          invoiceId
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

  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    InvoiceResponse | InvoiceListResponse
  >(
    queryClient,
    snapshots,
    INVOICE_PAYMENT_QUERY_NAMES,
    (previous, _args, _queryKey, queryName) => {
      if (queryName === INVOICE_DETAIL_QUERY_NAME) {
        const invoice = previous as InvoiceResponse | undefined;

        return invoice
          ? applyBillingPatientToInvoice(invoice, invoiceId, billingPatientId)
          : invoice;
      }

      return applyBillingPatientToInvoiceList(
        previous as InvoiceListResponse | undefined,
        invoiceId,
        billingPatientId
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
      ? toSplitPaymentPatch(invoiceId, body)
      : toSinglePaymentPatch(invoiceId, body);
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

export function applyConfirmedInvoicePaymentAmount(
  queryClient: QueryClient,
  paymentId: string,
  amount: number | string
): void {
  void applyInvoicePaymentAmountToCaches(queryClient, paymentId, amount);
}

export function applyConfirmedInvoicePaymentDeletion(
  queryClient: QueryClient,
  paymentId: string
): void {
  void applyInvoicePaymentDeletionToCaches(queryClient, paymentId);
}

export function syncInvoicePaymentSummaryToRelatedCaches(
  queryClient: QueryClient,
  invoice: InvoiceResponse
): void {
  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    VisitListResponse | VisitResponse | DashboardTodayVisitsResponse
  >(
    queryClient,
    [],
    VISIT_PAYMENT_QUERY_NAMES,
    (previous, args, _queryKey, queryName) => {
      if (queryName === VISIT_LIST_QUERY_NAME) {
        const visitList = previous as VisitListResponse | undefined;
        if (!visitList) {
          return visitList;
        }

        const queryArgs = (args as GetVisitsQueryParams | null) ?? {};
        let didChange = false;
        let removedCount = 0;
        const data = visitList.data.flatMap((visit) => {
          const next = applyInvoiceSummaryToVisit(visit, invoice);
          if (next === visit) {
            return [visit];
          }

          didChange = true;
          if (!matchesVisitListInvoiceFilters(next, queryArgs)) {
            removedCount += 1;

            return [];
          }

          return [next];
        });

        return didChange
          ? {
              ...visitList,
              data,
              meta: updateMetaTotal(
                visitList.meta,
                -removedCount
              ) as VisitListResponse['meta']
            }
          : visitList;
      }

      if (queryName === VISIT_DETAIL_QUERY_NAME) {
        return previous
          ? applyInvoiceSummaryToVisit(previous as VisitResponse, invoice)
          : previous;
      }

      const todayVisits = previous as DashboardTodayVisitsResponse | undefined;
      if (!todayVisits) {
        return todayVisits;
      }

      let didChange = false;
      const data = todayVisits.map((visit) => {
        const next = applyInvoiceSummaryToVisit(visit, invoice);
        if (next !== visit) {
          didChange = true;
        }

        return next;
      });

      return didChange ? data : todayVisits;
    }
  );

  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    TreatmentPlansListResponse | TreatmentPlanResponse
  >(
    queryClient,
    [],
    TREATMENT_PLAN_PAYMENT_QUERY_NAMES,
    (previous, _args, _queryKey, queryName) => {
      if (queryName === TREATMENT_PLAN_LIST_QUERY_NAME) {
        const list = previous as TreatmentPlansListResponse | undefined;
        if (!list) {
          return list;
        }

        let didChange = false;
        const data = list.data.map((plan) => {
          const next = applyInvoiceSummaryToTreatmentPlanInvoice(plan, invoice);
          if (next !== plan) {
            didChange = true;
          }

          return next;
        });

        return didChange ? { ...list, data } : list;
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
  return applyInvoicePaymentAmountToCaches(queryClient, paymentId, amount);
}

export function applyOptimisticInvoicePaymentDeletion(
  queryClient: QueryClient,
  paymentId: string
): OptimisticInvoicePaymentMutationSnapshot {
  return applyInvoicePaymentDeletionToCaches(queryClient, paymentId);
}

export function replaceOptimisticInvoicePaymentIds(
  queryClient: QueryClient,
  snapshot: OptimisticInvoicePaymentSnapshot,
  paymentIds: string[]
): void {
  if (snapshot.optimisticPaymentIds.length === 0 || paymentIds.length === 0) {
    return;
  }

  updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
    InvoiceResponse | InvoiceListResponse
  >(
    queryClient,
    [],
    INVOICE_PAYMENT_QUERY_NAMES,
    (previous, _args, _queryKey, queryName) => {
      if (queryName === INVOICE_DETAIL_QUERY_NAME) {
        return previous
          ? replaceOptimisticPaymentIdsInInvoice(
              previous as InvoiceResponse,
              snapshot.optimisticPaymentIds,
              paymentIds
            )
          : previous;
      }

      return replaceOptimisticIdsInInvoiceList(
        previous as InvoiceListResponse | undefined,
        snapshot.optimisticPaymentIds,
        paymentIds
      );
    }
  );
}
