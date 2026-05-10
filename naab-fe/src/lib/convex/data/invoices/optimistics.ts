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
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const CONVEX_QUERY = 'convexQuery';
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

type ConvexQueryKey = readonly [typeof CONVEX_QUERY, string, unknown?];
type InvoiceWithPayments = InvoiceListItem | InvoiceResponse;
type OptimisticPaymentMethod = NonNullable<
  AddInvoicePaymentRequest['paymentMethod']
>;

interface QueryCacheSnapshot {
  queryKey: QueryKey;
  data: unknown;
}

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

let optimisticPaymentSequence = 0;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isConvexQueryKeyForFunctionName(
  queryKey: readonly unknown[],
  queryName: string
): queryKey is ConvexQueryKey {
  return queryKey[0] === CONVEX_QUERY && queryKey[1] === queryName;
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
  optimisticPaymentSequence += 1;

  return `${OPTIMISTIC_PAYMENT_ID_PREFIX}${Date.now()}:${optimisticPaymentSequence}`;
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

function updateMetaTotal(meta: unknown, delta: number): unknown {
  if (!isRecord(meta) || typeof meta.total !== 'number') {
    return meta;
  }

  return {
    ...meta,
    total: Math.max(0, meta.total + delta)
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

function setQueryDataWithSnapshot<TData>(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  queryKey: QueryKey,
  updater: (previous: TData | undefined) => TData | undefined
): void {
  const previous = queryClient.getQueryData<TData>(queryKey);
  const next = updater(previous);

  if (next === previous) {
    return;
  }

  snapshots.push({ queryKey, data: previous });
  queryClient.setQueryData(queryKey, next);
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

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, INVOICE_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = query.queryKey[2];
    setQueryDataWithSnapshot<InvoiceListResponse>(
      queryClient,
      snapshots,
      query.queryKey,
      (previous) => applyPaymentToInvoiceList(previous, patch, nowIso, args)
    );
  }
}

function updateVisitCaches(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  patch: InvoicePaymentPatch
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, VISIT_LIST_QUERY_NAME) ||
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        VISIT_DETAIL_QUERY_NAME
      ) ||
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        DASHBOARD_TODAY_VISITS_QUERY_NAME
      )
  });

  for (const query of queries) {
    if (
      isConvexQueryKeyForFunctionName(query.queryKey, VISIT_LIST_QUERY_NAME)
    ) {
      const args = isRecord(query.queryKey[2])
        ? (query.queryKey[2] as GetVisitsQueryParams)
        : {};
      setQueryDataWithSnapshot<VisitListResponse>(
        queryClient,
        snapshots,
        query.queryKey,
        (previous) => applyPaymentToVisitList(previous, patch, args)
      );
      continue;
    }

    if (
      isConvexQueryKeyForFunctionName(query.queryKey, VISIT_DETAIL_QUERY_NAME)
    ) {
      setQueryDataWithSnapshot<VisitResponse>(
        queryClient,
        snapshots,
        query.queryKey,
        (previous) =>
          previous ? applyPaymentToVisit(previous, patch) : previous
      );
      continue;
    }

    setQueryDataWithSnapshot<DashboardTodayVisitsResponse>(
      queryClient,
      snapshots,
      query.queryKey,
      (previous) => applyPaymentToDashboardTodayVisits(previous, patch)
    );
  }
}

function updateTreatmentPlanCaches(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  patch: InvoicePaymentPatch
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        TREATMENT_PLAN_LIST_QUERY_NAME
      ) ||
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        TREATMENT_PLAN_DETAIL_QUERY_NAME
      )
  });

  for (const query of queries) {
    if (
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        TREATMENT_PLAN_LIST_QUERY_NAME
      )
    ) {
      setQueryDataWithSnapshot<TreatmentPlansListResponse>(
        queryClient,
        snapshots,
        query.queryKey,
        (previous) => applyPaymentToTreatmentPlanList(previous, patch)
      );
      continue;
    }

    setQueryDataWithSnapshot<TreatmentPlanResponse>(
      queryClient,
      snapshots,
      query.queryKey,
      (previous) =>
        previous
          ? applyPaymentToTreatmentPlanInvoice(previous, patch)
          : previous
    );
  }
}

function updateVisitCachesWithPaymentDelta(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  update: ConfirmedPaymentCacheUpdate
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, VISIT_LIST_QUERY_NAME) ||
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        VISIT_DETAIL_QUERY_NAME
      ) ||
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        DASHBOARD_TODAY_VISITS_QUERY_NAME
      )
  });

  for (const query of queries) {
    if (
      isConvexQueryKeyForFunctionName(query.queryKey, VISIT_LIST_QUERY_NAME)
    ) {
      const args = isRecord(query.queryKey[2])
        ? (query.queryKey[2] as GetVisitsQueryParams)
        : {};
      setQueryDataWithSnapshot<VisitListResponse>(
        queryClient,
        snapshots,
        query.queryKey,
        (previous) => {
          if (!previous) {
            return previous;
          }

          let didChange = false;
          let removedCount = 0;
          const data = previous.data.flatMap((visit) => {
            const next = applyPaymentDeltaToVisit(
              visit,
              update.invoiceId,
              update.delta
            );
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
      );
      continue;
    }

    if (
      isConvexQueryKeyForFunctionName(query.queryKey, VISIT_DETAIL_QUERY_NAME)
    ) {
      setQueryDataWithSnapshot<VisitResponse>(
        queryClient,
        snapshots,
        query.queryKey,
        (previous) =>
          previous
            ? applyPaymentDeltaToVisit(previous, update.invoiceId, update.delta)
            : previous
      );
      continue;
    }

    setQueryDataWithSnapshot<DashboardTodayVisitsResponse>(
      queryClient,
      snapshots,
      query.queryKey,
      (previous) => {
        if (!previous) {
          return previous;
        }

        let didChange = false;
        const data = previous.map((visit) => {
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

        return didChange ? data : previous;
      }
    );
  }
}

function updateTreatmentPlanCachesWithPaymentDelta(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  update: ConfirmedPaymentCacheUpdate
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        TREATMENT_PLAN_LIST_QUERY_NAME
      ) ||
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        TREATMENT_PLAN_DETAIL_QUERY_NAME
      )
  });

  for (const query of queries) {
    if (
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        TREATMENT_PLAN_LIST_QUERY_NAME
      )
    ) {
      setQueryDataWithSnapshot<TreatmentPlansListResponse>(
        queryClient,
        snapshots,
        query.queryKey,
        (previous) => {
          if (!previous) {
            return previous;
          }

          let didChange = false;
          const data = previous.data.map((plan) => {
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

          return didChange ? { ...previous, data } : previous;
        }
      );
      continue;
    }

    setQueryDataWithSnapshot<TreatmentPlanResponse>(
      queryClient,
      snapshots,
      query.queryKey,
      (previous) =>
        previous
          ? applyPaymentDeltaToTreatmentPlanInvoice(
              previous,
              update.invoiceId,
              update.delta
            )
          : previous
    );
  }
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
  const parsedAmount = parseAmount(amount);
  if (parsedAmount === null || parsedAmount <= 0) {
    return;
  }

  let confirmedUpdate: ConfirmedPaymentCacheUpdate | null = null;
  const captureUpdate = (update: ConfirmedPaymentCacheUpdate) => {
    confirmedUpdate ??= update;
  };
  const snapshots: QueryCacheSnapshot[] = [];
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        INVOICE_LIST_QUERY_NAME
      ) ||
      isConvexQueryKeyForFunctionName(query.queryKey, INVOICE_DETAIL_QUERY_NAME)
  });

  for (const query of queries) {
    if (
      isConvexQueryKeyForFunctionName(query.queryKey, INVOICE_DETAIL_QUERY_NAME)
    ) {
      setQueryDataWithSnapshot<InvoiceResponse>(
        queryClient,
        snapshots,
        query.queryKey,
        (previous) => {
          if (!previous) {
            return previous;
          }

          const result = applyConfirmedPaymentAmountToInvoice(
            previous,
            paymentId,
            parsedAmount
          );
          if (!result) {
            return previous;
          }

          captureUpdate({ invoiceId: previous.id, delta: result.delta });

          return result.invoice;
        }
      );
      continue;
    }

    const args = query.queryKey[2];
    setQueryDataWithSnapshot<InvoiceListResponse>(
      queryClient,
      snapshots,
      query.queryKey,
      (previous) =>
        applyConfirmedPaymentAmountToInvoiceList(
          previous,
          paymentId,
          parsedAmount,
          args,
          captureUpdate
        )
    );
  }

  if (confirmedUpdate) {
    updateVisitCachesWithPaymentDelta(queryClient, snapshots, confirmedUpdate);
    updateTreatmentPlanCachesWithPaymentDelta(
      queryClient,
      snapshots,
      confirmedUpdate
    );
  }
}

export function applyConfirmedInvoicePaymentDeletion(
  queryClient: QueryClient,
  paymentId: string
): void {
  let confirmedUpdate: ConfirmedPaymentCacheUpdate | null = null;
  const captureUpdate = (update: ConfirmedPaymentCacheUpdate) => {
    confirmedUpdate ??= update;
  };
  const snapshots: QueryCacheSnapshot[] = [];
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        INVOICE_LIST_QUERY_NAME
      ) ||
      isConvexQueryKeyForFunctionName(query.queryKey, INVOICE_DETAIL_QUERY_NAME)
  });

  for (const query of queries) {
    if (
      isConvexQueryKeyForFunctionName(query.queryKey, INVOICE_DETAIL_QUERY_NAME)
    ) {
      setQueryDataWithSnapshot<InvoiceResponse>(
        queryClient,
        snapshots,
        query.queryKey,
        (previous) => {
          if (!previous) {
            return previous;
          }

          const result = applyConfirmedPaymentDeletionToInvoice(
            previous,
            paymentId
          );
          if (!result) {
            return previous;
          }

          captureUpdate({ invoiceId: previous.id, delta: result.delta });

          return result.invoice;
        }
      );
      continue;
    }

    const args = query.queryKey[2];
    setQueryDataWithSnapshot<InvoiceListResponse>(
      queryClient,
      snapshots,
      query.queryKey,
      (previous) =>
        applyConfirmedPaymentDeletionToInvoiceList(
          previous,
          paymentId,
          args,
          captureUpdate
        )
    );
  }

  if (confirmedUpdate) {
    updateVisitCachesWithPaymentDelta(queryClient, snapshots, confirmedUpdate);
    updateTreatmentPlanCachesWithPaymentDelta(
      queryClient,
      snapshots,
      confirmedUpdate
    );
  }
}

export function replaceOptimisticInvoicePaymentIds(
  queryClient: QueryClient,
  snapshot: OptimisticInvoicePaymentSnapshot,
  paymentIds: string[]
): void {
  if (snapshot.optimisticPaymentIds.length === 0 || paymentIds.length === 0) {
    return;
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        INVOICE_LIST_QUERY_NAME
      ) ||
      isConvexQueryKeyForFunctionName(query.queryKey, INVOICE_DETAIL_QUERY_NAME)
  });

  for (const query of queries) {
    if (
      isConvexQueryKeyForFunctionName(query.queryKey, INVOICE_DETAIL_QUERY_NAME)
    ) {
      setQueryDataWithSnapshot<InvoiceResponse>(
        queryClient,
        [],
        query.queryKey,
        (previous) =>
          previous
            ? replaceOptimisticPaymentIdsInInvoice(
                previous,
                snapshot.optimisticPaymentIds,
                paymentIds
              )
            : previous
      );
      continue;
    }

    setQueryDataWithSnapshot<InvoiceListResponse>(
      queryClient,
      [],
      query.queryKey,
      (previous) =>
        replaceOptimisticIdsInInvoiceList(
          previous,
          snapshot.optimisticPaymentIds,
          paymentIds
        )
    );
  }
}
