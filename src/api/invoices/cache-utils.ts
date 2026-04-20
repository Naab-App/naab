import type { QueryClient } from '@tanstack/react-query';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { calculateCommissionShare } from '../common/financial-context';
import {
  invalidateSalesRelatedStats,
  optimisticallyAdjustCashFlowIncome,
  optimisticallyAdjustDashboardStats,
  optimisticallyAdjustOutstandingAmount,
  optimisticallyAdjustSalesStats,
  optimisticallyReduceRevenueAndOutstanding,
  optimisticallyReduceSalesStats,
  restoreCashFlowIncome,
  restoreDashboardStats,
  restoreSalesStats
} from '../dashboard/cache-utils';
import type {
  CashFlowResponse,
  DashboardStatsResponse,
  SalesStatsResponse
} from '../dashboard/types';
import { patientsKeys } from '../patients/keys';
import type { PatientListResponse } from '../patients/types';
import {
  type TreasuryOptimisticContext,
  optimisticallyAdjustTreasuryTotals,
  optimisticallyReduceTreasuryTotals,
  restoreTreasuryQueries,
  saveTreasuryQueries
} from '../treasury/cache-utils';
import { treasuryKeys } from '../treasury/keys';
import { treatmentPlansKeys } from '../treatment-plans/keys';
import type {
  CreateTreatmentPlanResponse,
  TreatmentPlansListResponse
} from '../treatment-plans/types';
import { visitsKeys } from '../visits/keys';
import type { VisitListResponse, VisitResponse } from '../visits/types';
import { invoicesKeys } from './keys';
import { queryOptions as invoicesQueryOptions } from './query-options';
import { functions } from './requests';
import type {
  AddInvoicePaymentRequest,
  AddInvoicePaymentResponse,
  CreateInvoiceRequest,
  InvoiceListResponse,
  InvoiceResponse,
  UpdateInvoiceRequest
} from './types';
import { parseNumeric } from '@/utils/common/currency';

export type InvoiceOptimisticContext = OptimisticContext<
  InvoiceResponse,
  InvoiceListResponse
>;

type InvoiceListItem = InvoiceListResponse['data'][number];
type InvoicePayment = NonNullable<InvoiceResponse['payments']>[number];

function buildOptimisticPayment(
  invoiceId: string,
  patientId: string,
  paymentAmount: number,
  paymentBody: AddInvoicePaymentRequest,
  optimisticPaymentId: string
): InvoicePayment {
  const now = new Date().toISOString();

  return {
    id: optimisticPaymentId,
    invoiceId,
    patientId,
    organizationId: '',
    paymentNumber: 0,
    amount: String(paymentAmount),
    paymentMethod: paymentBody.paymentMethod ?? 'cash',
    sourceType: 'direct_payment',
    isReadOnly: false,
    reference: null,
    receivedAt: paymentBody.receivedAt ?? now,
    notes: paymentBody.notes ?? null,
    createdAt: now,
    updatedAt: now
  };
}

function replaceOptimisticPayment(
  payments: InvoicePayment[] | undefined,
  optimisticPaymentId: string,
  payment: AddInvoicePaymentResponse
): InvoicePayment[] | undefined {
  if (!Array.isArray(payments)) {
    return payments;
  }

  const filteredPayments = payments.filter(
    (item) => item.id !== optimisticPaymentId
  );
  const hasActualPayment = filteredPayments.some(
    (item) => item.id === payment.id
  );

  if (hasActualPayment) {
    return filteredPayments;
  }

  return [payment as InvoicePayment, ...filteredPayments];
}

function getInvoicePatientId(
  invoice: InvoiceResponse | undefined
): string | null {
  if (!invoice) return null;
  const withPatientId = invoice as { patientId?: string };
  if (withPatientId.patientId) return withPatientId.patientId;
  const patient = (invoice as { patient?: { id?: string } }).patient;

  return patient?.id ?? null;
}

const cacheUtils = createCacheUtils<
  InvoiceResponse,
  InvoiceListResponse,
  CreateInvoiceRequest,
  UpdateInvoiceRequest,
  InvoiceListItem
>({
  keys: {
    all: invoicesKeys.all,
    lists: invoicesKeys.lists,
    detail: invoicesKeys.detail
  }
});

export const onMutateDeleteInvoice = cacheUtils.onMutateDelete;
export const onErrorInvoice = cacheUtils.onError;
export const setInvoiceFromResponse = cacheUtils.setUpdatedFromResponse;

export function upsertInvoiceInCaches(
  queryClient: QueryClient,
  invoice: InvoiceResponse
): void {
  queryClient.setQueryData(invoicesKeys.detail(invoice.id), invoice);
  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;
      const idx = old.data.findIndex((item) => item.id === invoice.id);
      const listItem = invoice as unknown as InvoiceListItem;
      if (idx >= 0) {
        return {
          ...old,
          data: old.data.map((item, i) => (i === idx ? listItem : item))
        };
      }

      return {
        ...old,
        data: [listItem, ...old.data],
        meta: { ...old.meta, total: old.meta.total + 1 }
      };
    }
  );
}

export async function syncInvoiceFromServer(
  queryClient: QueryClient,
  invoiceId: string
): Promise<void> {
  try {
    const invoice = await queryClient.fetchQuery({
      queryKey: invoicesKeys.detail(invoiceId),
      queryFn: () => functions.getInvoice(invoiceId),
      staleTime: 0
    });
    upsertInvoiceInCaches(queryClient, invoice);
  } catch {
    void 0;
  }
}

export function removeInvoiceFromCaches(
  queryClient: QueryClient,
  invoiceId: string
): void {
  queryClient.removeQueries({ queryKey: invoicesKeys.detail(invoiceId) });
  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;
      if (!old.data.some((item) => item.id === invoiceId)) {
        return old;
      }

      return {
        ...old,
        data: old.data.filter((item) => item.id !== invoiceId),
        meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) }
      };
    }
  );
}

export interface DentistContext {
  myDentistId: string | null;
  invoiceDentistId: string | null;
  commissionRate: number;
}

export interface AddPaymentOptimisticContext {
  previousLists: [readonly unknown[], InvoiceListResponse | undefined][];
  previousDetail: InvoiceResponse | undefined;
  previousVisits: [readonly unknown[], VisitListResponse | undefined][];
  previousTreatmentPlans: [
    readonly unknown[],
    TreatmentPlansListResponse | undefined
  ][];
  previousPatientLists: [readonly unknown[], PatientListResponse | undefined][];
  previousSalesStats: SalesStatsResponse | undefined;
  previousDashboardStats: DashboardStatsResponse | undefined;
  previousCashFlowWeekly: CashFlowResponse | undefined;
  previousCashFlowMonthly: CashFlowResponse | undefined;
  previousTreasury: TreasuryOptimisticContext | undefined;
  optimisticPaymentId: string;
}

export async function onMutateAddPayment(
  queryClient: QueryClient,
  invoiceId: string,
  paymentBody: AddInvoicePaymentRequest,
  dentistContext?: DentistContext
): Promise<AddPaymentOptimisticContext> {
  const paymentAmount = parseNumeric(paymentBody.amount);
  const optimisticPaymentId = `optimistic-payment-${invoiceId}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  await queryClient.cancelQueries({
    queryKey: invoicesKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: invoicesKeys.detail(invoiceId)
  });

  const previousDetail = queryClient.getQueryData<InvoiceResponse>(
    invoicesKeys.detail(invoiceId)
  );

  const listQueries = queryClient.getQueriesData<InvoiceListResponse>({
    queryKey: invoicesKeys.lists()
  });
  const previousLists = listQueries.map(
    ([key, data]) =>
      [key, data] as [readonly unknown[], InvoiceListResponse | undefined]
  );

  let baseBalance = previousDetail ? parseNumeric(previousDetail.balance) : 0;

  if (!previousDetail) {
    for (const [, listData] of listQueries) {
      const listInvoice = listData?.data.find(
        (invoice) => invoice.id === invoiceId
      );
      if (listInvoice) {
        baseBalance = parseNumeric(listInvoice.balance);
        break;
      }
    }
  }

  const patientId =
    getInvoicePatientId(previousDetail) ??
    listQueries
      .flatMap(([, listData]) => listData?.data ?? [])
      .find((invoice) => invoice.id === invoiceId)?.patientId ??
    '';
  const optimisticPayment = buildOptimisticPayment(
    invoiceId,
    patientId,
    paymentAmount,
    paymentBody,
    optimisticPaymentId
  );

  const newStatus: InvoiceResponse['status'] =
    baseBalance - paymentAmount <= 0 ? 'paid' : 'partial';

  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((invoice) => {
          if (invoice.id !== invoiceId) return invoice;

          const newPaidAmount =
            parseNumeric(invoice.paidAmount) + paymentAmount;
          const newBalance = Math.max(
            0,
            parseNumeric(invoice.balance) - paymentAmount
          );
          const listStatus: InvoiceListItem['status'] =
            newBalance <= 0 ? 'paid' : 'partial';

          return {
            ...invoice,
            paidAmount: String(newPaidAmount),
            balance: String(newBalance),
            status: listStatus,
            payments: Array.isArray(invoice.payments)
              ? [optimisticPayment, ...invoice.payments]
              : invoice.payments
          };
        })
      };
    }
  );

  if (previousDetail) {
    const newPaidAmount =
      parseNumeric(previousDetail.paidAmount) + paymentAmount;
    const newBalance = Math.max(
      0,
      parseNumeric(previousDetail.balance) - paymentAmount
    );

    queryClient.setQueryData<InvoiceResponse>(invoicesKeys.detail(invoiceId), {
      ...previousDetail,
      paidAmount: String(newPaidAmount),
      balance: String(newBalance),
      status: newStatus,
      payments: Array.isArray(previousDetail.payments)
        ? [optimisticPayment, ...previousDetail.payments]
        : [optimisticPayment]
    });
  }

  let previousVisits: [readonly unknown[], VisitListResponse | undefined][] =
    [];
  let previousTreatmentPlans: [
    readonly unknown[],
    TreatmentPlansListResponse | undefined
  ][] = [];

  if (patientId) {
    await queryClient.cancelQueries({
      queryKey: visitsKeys.lists(),
      predicate: (query) => {
        const filters = query.queryKey[2] as { patientId?: string } | undefined;

        return filters?.patientId === patientId;
      }
    });

    const visitQueries = queryClient.getQueriesData<VisitListResponse>({
      queryKey: visitsKeys.lists(),
      predicate: (query) => {
        const filters = query.queryKey[2] as { patientId?: string } | undefined;

        return filters?.patientId === patientId;
      }
    });
    previousVisits = visitQueries.map(
      ([key, data]) =>
        [key, data] as [readonly unknown[], VisitListResponse | undefined]
    );

    queryClient.setQueriesData<VisitListResponse>(
      {
        queryKey: visitsKeys.lists(),
        predicate: (query) => {
          const filters = query.queryKey[2] as
            | { patientId?: string }
            | undefined;

          return filters?.patientId === patientId;
        }
      },
      (old) => {
        if (!old) return old;

        return {
          ...old,
          data: old.data.map((visit) => {
            if (visit.invoiceId !== invoiceId) return visit;

            const nextPaid =
              parseNumeric(visit.invoicePaidAmount) + paymentAmount;

            return {
              ...visit,
              invoiceStatus: newStatus,
              invoicePaidAmount: nextPaid
            };
          })
        };
      }
    );

    await queryClient.cancelQueries({
      queryKey: treatmentPlansKeys.lists(),
      predicate: (query) => {
        const filters = query.queryKey[2] as { patientId?: string } | undefined;

        return filters?.patientId === patientId;
      }
    });

    const treatmentPlanQueries =
      queryClient.getQueriesData<TreatmentPlansListResponse>({
        queryKey: treatmentPlansKeys.lists(),
        predicate: (query) => {
          const filters = query.queryKey[2] as
            | { patientId?: string }
            | undefined;

          return filters?.patientId === patientId;
        }
      });
    previousTreatmentPlans = treatmentPlanQueries.map(
      ([key, data]) =>
        [key, data] as [
          readonly unknown[],
          TreatmentPlansListResponse | undefined
        ]
    );

    queryClient.setQueriesData<TreatmentPlansListResponse>(
      {
        queryKey: treatmentPlansKeys.lists(),
        predicate: (query) => {
          const filters = query.queryKey[2] as
            | { patientId?: string }
            | undefined;

          return filters?.patientId === patientId;
        }
      },
      (old) => {
        if (!old) return old;

        return {
          ...old,
          data: old.data.map((plan) => {
            if (plan.invoice?.id !== invoiceId) return plan;

            const inv = plan.invoice;
            const nextPaidAmount = parseNumeric(inv.paidAmount) + paymentAmount;
            const nextBalance = Math.max(
              0,
              parseNumeric(inv.balance) - paymentAmount
            );
            const planStatus: typeof inv.status =
              nextBalance <= 0 ? 'paid' : 'partial';

            return {
              ...plan,
              invoice: {
                ...inv,
                paidAmount: String(nextPaidAmount),
                balance: String(nextBalance),
                status: planStatus
              }
            };
          })
        };
      }
    );
  }

  const isMyPayment =
    dentistContext &&
    dentistContext.myDentistId &&
    dentistContext.invoiceDentistId &&
    dentistContext.myDentistId === dentistContext.invoiceDentistId;

  let previousSalesStats: SalesStatsResponse | undefined;
  let previousDashboardStats: DashboardStatsResponse | undefined;
  let previousCashFlowWeekly: CashFlowResponse | undefined;
  let previousCashFlowMonthly: CashFlowResponse | undefined;

  if (isMyPayment) {
    const dentistShare =
      Math.round(
        ((paymentAmount * dentistContext.commissionRate) / 100) * 100
      ) / 100;

    previousSalesStats = await optimisticallyAdjustSalesStats(
      queryClient,
      dentistShare,
      paymentAmount
    );
    previousDashboardStats = await optimisticallyAdjustDashboardStats(
      queryClient,
      dentistShare,
      paymentAmount
    );
    const cashFlowPrevious = await optimisticallyAdjustCashFlowIncome(
      queryClient,
      paymentBody.receivedAt,
      dentistShare
    );
    previousCashFlowWeekly = cashFlowPrevious.previousWeekly;
    previousCashFlowMonthly = cashFlowPrevious.previousMonthly;
  }

  let previousTreasury: TreasuryOptimisticContext | undefined;
  if (dentistContext?.invoiceDentistId) {
    previousTreasury = saveTreasuryQueries(queryClient);
    optimisticallyAdjustTreasuryTotals(
      queryClient,
      paymentAmount,
      dentistContext.commissionRate
    );
  }

  let previousPatientLists: [
    readonly unknown[],
    PatientListResponse | undefined
  ][] = [];

  if (patientId) {
    await queryClient.cancelQueries({
      queryKey: patientsKeys.lists(),
      exact: false
    });

    const patientListQueries = queryClient.getQueriesData<PatientListResponse>({
      queryKey: patientsKeys.lists(),
      exact: false
    });
    previousPatientLists = patientListQueries.map(
      ([key, data]) =>
        [key, data] as [readonly unknown[], PatientListResponse | undefined]
    );

    queryClient.setQueriesData<PatientListResponse>(
      { queryKey: patientsKeys.lists(), exact: false },
      (old) => {
        if (!old) return old;

        return {
          ...old,
          data: old.data.map((p) => {
            if (p.id !== patientId) return p;

            const nextPaid = parseNumeric(p.totalPaid) + paymentAmount;
            const nextUnpaid = Math.max(
              0,
              parseNumeric(p.totalUnpaid) - paymentAmount
            );

            return {
              ...p,
              totalPaid: nextPaid,
              totalUnpaid: nextUnpaid
            };
          })
        };
      }
    );
  }

  return {
    previousLists,
    previousDetail,
    previousVisits,
    previousTreatmentPlans,
    previousPatientLists,
    previousSalesStats,
    previousDashboardStats,
    previousCashFlowWeekly,
    previousCashFlowMonthly,
    previousTreasury,
    optimisticPaymentId
  };
}

export function onErrorAddPayment(
  queryClient: QueryClient,
  invoiceId: string,
  context: AddPaymentOptimisticContext | undefined
): void {
  if (!context) return;

  for (const [key, data] of context.previousLists) {
    queryClient.setQueryData(key, data);
  }

  if (context.previousDetail) {
    queryClient.setQueryData(
      invoicesKeys.detail(invoiceId),
      context.previousDetail
    );
  }

  for (const [key, data] of context.previousVisits) {
    queryClient.setQueryData(key, data);
  }

  for (const [key, data] of context.previousTreatmentPlans) {
    queryClient.setQueryData(key, data);
  }

  for (const [key, data] of context.previousPatientLists) {
    queryClient.setQueryData(key, data);
  }

  restoreSalesStats(queryClient, context.previousSalesStats);
  restoreDashboardStats(queryClient, context.previousDashboardStats);
  restoreCashFlowIncome(
    queryClient,
    context.previousCashFlowWeekly,
    context.previousCashFlowMonthly
  );
  restoreTreasuryQueries(queryClient, context.previousTreasury);
}

export function onSuccessAddPayment(
  queryClient: QueryClient,
  invoiceId: string,
  payment: AddInvoicePaymentResponse,
  context: AddPaymentOptimisticContext | undefined
): void {
  const viewerShareRaw = payment.viewerDentistShare;
  const viewerShare =
    viewerShareRaw !== undefined && viewerShareRaw !== null
      ? parseNumeric(String(viewerShareRaw))
      : null;
  const paymentAmount = parseNumeric(String(payment.amount));

  if (viewerShare !== null) {
    restoreSalesStats(queryClient, context?.previousSalesStats);
    restoreDashboardStats(queryClient, context?.previousDashboardStats);
    restoreCashFlowIncome(
      queryClient,
      context?.previousCashFlowWeekly,
      context?.previousCashFlowMonthly
    );
    if (viewerShare > 0) {
      void optimisticallyAdjustSalesStats(
        queryClient,
        viewerShare,
        paymentAmount
      );
      void optimisticallyAdjustDashboardStats(
        queryClient,
        viewerShare,
        paymentAmount
      );
      void optimisticallyAdjustCashFlowIncome(
        queryClient,
        payment.receivedAt,
        viewerShare
      );
    }
  }

  if (!context) {
    return;
  }

  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((invoice) => {
          if (invoice.id !== invoiceId) {
            return invoice;
          }

          return {
            ...invoice,
            payments: replaceOptimisticPayment(
              invoice.payments,
              context.optimisticPaymentId,
              payment
            )
          };
        })
      };
    }
  );

  queryClient.setQueryData<InvoiceResponse>(
    invoicesKeys.detail(invoiceId),
    (oldDetail) => {
      if (!oldDetail) {
        return oldDetail;
      }

      const previousPayments = Array.isArray(oldDetail.payments)
        ? oldDetail.payments
        : [];
      const nextPayments = replaceOptimisticPayment(
        previousPayments,
        context.optimisticPaymentId,
        payment
      );

      return {
        ...oldDetail,
        payments: nextPayments ?? [payment as InvoicePayment]
      };
    }
  );
}

function invalidateRelatedInvoiceQueries(queryClient: QueryClient): void {
  invalidateSalesRelatedStats(queryClient);
  queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
  queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
  queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
  queryClient.invalidateQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });
}

export function onSettledAddPayment(
  queryClient: QueryClient,
  error: unknown,
  context: AddPaymentOptimisticContext | undefined
): void {
  if (error) {
    invalidateRelatedInvoiceQueries(queryClient);

    return;
  }

  invalidateSalesRelatedStats(queryClient, { invalidateCashFlow: false });

  if (!context?.previousTreasury) {
    queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
  }

  const patientCachesOptimisticallyUpdated =
    (context?.previousPatientLists?.length ?? 0) > 0;

  if (!patientCachesOptimisticallyUpdated) {
    queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
    queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
    queryClient.invalidateQueries({
      queryKey: patientsKeys.lists(),
      exact: false
    });
  }
}

export function onSettledInvoice(
  queryClient: QueryClient,
  _invoiceId?: string
): void {
  invalidateRelatedInvoiceQueries(queryClient);
}

export interface DeleteInvoiceVariables {
  invoiceId: string;
  visitId?: string | null;
  treatmentPlanId?: string | null;
  patientId?: string | null;
  dentistContext?: DentistContext;
}

export interface DeleteInvoiceOptimisticContext extends InvoiceOptimisticContext {
  previousInvoiceLists: [readonly unknown[], InvoiceListResponse | undefined][];
  previousVisitLists: [readonly unknown[], VisitListResponse | undefined][];
  previousTreatmentPlanLists: [
    readonly unknown[],
    TreatmentPlansListResponse | undefined
  ][];
  previousDashboardStats: DashboardStatsResponse | undefined;
  previousSalesStats: SalesStatsResponse | undefined;
  previousTreasury: TreasuryOptimisticContext | undefined;
}

export interface TreatmentPlanCascadeOptimisticSnapshot {
  previousTreatmentPlanLists: [
    readonly unknown[],
    TreatmentPlansListResponse | undefined
  ][];
}

export async function applyOptimisticTreatmentPlanCascadeRemoval(
  queryClient: QueryClient,
  treatmentPlanId: string,
  visitListQueries: [readonly unknown[], VisitListResponse | undefined][]
): Promise<TreatmentPlanCascadeOptimisticSnapshot> {
  await queryClient.cancelQueries({
    queryKey: treatmentPlansKeys.lists(),
    exact: false
  });

  const treatmentPlanListQueries =
    queryClient.getQueriesData<TreatmentPlansListResponse>({
      queryKey: treatmentPlansKeys.lists()
    });
  const previousTreatmentPlanLists = treatmentPlanListQueries.map(
    ([key, data]) =>
      [key, data] as [
        readonly unknown[],
        TreatmentPlansListResponse | undefined
      ]
  );

  const visitDetailIdsToRemove = new Set<string>();
  for (const [, data] of visitListQueries) {
    for (const v of data?.data ?? []) {
      if (v.treatmentPlanId === treatmentPlanId) {
        visitDetailIdsToRemove.add(v.id);
      }
    }
  }

  queryClient.setQueriesData<TreatmentPlansListResponse>(
    { queryKey: treatmentPlansKeys.lists() },
    (old) => {
      if (!old) return old;
      if (!old.data.some((p) => p.id === treatmentPlanId)) {
        return old;
      }

      return {
        ...old,
        data: old.data.filter((p) => p.id !== treatmentPlanId),
        meta: {
          ...old.meta,
          total: Math.max(0, old.meta.total - 1)
        }
      };
    }
  );

  queryClient.setQueriesData<VisitListResponse>(
    { queryKey: visitsKeys.lists() },
    (old) => {
      if (!old) return old;
      const filtered = old.data.filter(
        (v) => v.treatmentPlanId !== treatmentPlanId
      );
      const removed = old.data.length - filtered.length;

      return {
        ...old,
        data: filtered,
        meta: {
          ...old.meta,
          total: Math.max(0, old.meta.total - removed)
        }
      };
    }
  );

  queryClient.removeQueries({
    queryKey: treatmentPlansKeys.detail(treatmentPlanId)
  });

  for (const visitDetailId of visitDetailIdsToRemove) {
    queryClient.removeQueries({
      queryKey: visitsKeys.detail(visitDetailId)
    });
  }

  return { previousTreatmentPlanLists };
}

export function restoreTreatmentPlanCascadeSnapshots(
  queryClient: QueryClient,
  snapshot: TreatmentPlanCascadeOptimisticSnapshot
): void {
  for (const [key, data] of snapshot.previousTreatmentPlanLists) {
    queryClient.setQueryData(key, data);
  }
}

export async function onMutateDeleteInvoiceWithVisit(
  queryClient: QueryClient,
  variables: DeleteInvoiceVariables
): Promise<DeleteInvoiceOptimisticContext> {
  const invoiceListQueries = queryClient.getQueriesData<InvoiceListResponse>({
    queryKey: invoicesKeys.lists()
  });
  const previousInvoiceLists = invoiceListQueries.map(
    ([key, data]) =>
      [key, data] as [readonly unknown[], InvoiceListResponse | undefined]
  );
  const baseContext = await onMutateDeleteInvoice(
    queryClient,
    variables.invoiceId
  );

  await queryClient.cancelQueries({
    queryKey: visitsKeys.lists(),
    exact: false
  });

  const visitListQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: visitsKeys.lists()
  });
  const previousVisitLists = visitListQueries.map(
    ([key, data]) =>
      [key, data] as [readonly unknown[], VisitListResponse | undefined]
  );

  let previousTreatmentPlanLists: [
    readonly unknown[],
    TreatmentPlansListResponse | undefined
  ][] = [];

  if (variables.visitId) {
    queryClient.setQueriesData<VisitListResponse>(
      { queryKey: visitsKeys.lists() },
      (old) => {
        if (!old) return old;

        return {
          ...old,
          data: old.data.filter((v) => v.id !== variables.visitId),
          meta: {
            ...old.meta,
            total: Math.max(0, old.meta.total - 1)
          }
        };
      }
    );
    queryClient.removeQueries({
      queryKey: visitsKeys.detail(variables.visitId)
    });
  } else if (variables.treatmentPlanId) {
    const cascade = await applyOptimisticTreatmentPlanCascadeRemoval(
      queryClient,
      variables.treatmentPlanId,
      visitListQueries as [readonly unknown[], VisitListResponse | undefined][]
    );
    previousTreatmentPlanLists = cascade.previousTreatmentPlanLists;
  }

  const invoiceDetail = baseContext.previousDetail;

  let balance = 0;
  let paidAmount = 0;
  let paymentsCount = 0;
  if (invoiceDetail) {
    balance = parseNumeric(invoiceDetail.balance);
    paidAmount = parseNumeric(invoiceDetail.paidAmount);
    paymentsCount = invoiceDetail.payments?.length ?? 0;
  } else {
    for (const [, listData] of previousInvoiceLists) {
      const item = listData?.data.find((inv) => inv.id === variables.invoiceId);
      if (item) {
        balance = parseNumeric(item.balance);
        paidAmount = parseNumeric(item.paidAmount);
        paymentsCount = item.payments?.length ?? 0;
        break;
      }
    }
  }

  const isOutstanding = balance > 0;
  let previousDashboardStats: DashboardStatsResponse | undefined;
  let previousSalesStats: SalesStatsResponse | undefined;
  let previousTreasury: TreasuryOptimisticContext | undefined;
  const isMyInvoice =
    !!variables.dentistContext?.myDentistId &&
    !!variables.dentistContext?.invoiceDentistId &&
    variables.dentistContext.myDentistId ===
      variables.dentistContext.invoiceDentistId;
  const revenueReduction =
    isMyInvoice && variables.dentistContext
      ? calculateCommissionShare(
          paidAmount,
          variables.dentistContext.commissionRate
        )
      : 0;

  if (paidAmount > 0 || isOutstanding) {
    previousDashboardStats = await optimisticallyReduceRevenueAndOutstanding(
      queryClient,
      revenueReduction,
      balance,
      paymentsCount,
      isOutstanding ? 1 : 0
    );
  }

  if (isMyInvoice && (revenueReduction > 0 || isOutstanding)) {
    previousSalesStats = await optimisticallyReduceSalesStats(
      queryClient,
      revenueReduction,
      balance,
      paymentsCount
    );
  }

  if (paidAmount > 0 && variables.dentistContext?.invoiceDentistId) {
    previousTreasury = saveTreasuryQueries(queryClient);
    optimisticallyReduceTreasuryTotals(
      queryClient,
      paidAmount,
      variables.dentistContext.commissionRate
    );
  }

  return {
    ...baseContext,
    previousInvoiceLists,
    previousVisitLists,
    previousTreatmentPlanLists,
    previousDashboardStats,
    previousSalesStats,
    previousTreasury
  };
}

export function onErrorDeleteInvoiceWithVisit(
  queryClient: QueryClient,
  variables: DeleteInvoiceVariables,
  context: DeleteInvoiceOptimisticContext | undefined
): void {
  if (!context) {
    onErrorInvoice(queryClient, variables.invoiceId, context);
    restoreDashboardStats(queryClient, undefined);
    restoreSalesStats(queryClient, undefined);
    restoreTreasuryQueries(queryClient, undefined);

    return;
  }

  for (const [key, data] of context.previousInvoiceLists) {
    queryClient.setQueryData(key, data);
  }

  if (context.previousDetail) {
    queryClient.setQueryData(
      invoicesKeys.detail(variables.invoiceId),
      context.previousDetail
    );
  }

  for (const [key, data] of context.previousVisitLists) {
    queryClient.setQueryData(key, data);
  }

  for (const [key, data] of context.previousTreatmentPlanLists) {
    queryClient.setQueryData(key, data);
  }

  if (variables.visitId) {
    queryClient.invalidateQueries({
      queryKey: visitsKeys.detail(variables.visitId)
    });
  }

  if (variables.treatmentPlanId) {
    queryClient.invalidateQueries({
      queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
    });
  }

  restoreDashboardStats(queryClient, context.previousDashboardStats);
  restoreSalesStats(queryClient, context.previousSalesStats);
  restoreTreasuryQueries(queryClient, context.previousTreasury);
}

export function onSettledDeleteInvoiceWithVisit(
  queryClient: QueryClient,
  variables: DeleteInvoiceVariables
): void {
  onSettledInvoice(queryClient, variables.invoiceId);
  queryClient.removeQueries({
    queryKey: invoicesKeys.detail(variables.invoiceId)
  });
  queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
  if (variables.visitId) {
    queryClient.removeQueries({
      queryKey: visitsKeys.detail(variables.visitId)
    });
  }
  if (variables.patientId) {
    queryClient.invalidateQueries({
      queryKey: visitsKeys.toothHistoryByPatient(variables.patientId)
    });
  }
  queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
  if (variables.treatmentPlanId) {
    queryClient.removeQueries({
      queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
    });
  }
}

export interface CancelInvoiceOptimisticContext {
  previousLists: [readonly unknown[], InvoiceListResponse | undefined][];
  previousDetail: InvoiceResponse | undefined;
  previousDashboardStats: DashboardStatsResponse | undefined;
}

export async function onMutateCancelInvoice(
  queryClient: QueryClient,
  invoiceId: string
): Promise<CancelInvoiceOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: invoicesKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: invoicesKeys.detail(invoiceId)
  });

  const previousDetail = queryClient.getQueryData<InvoiceResponse>(
    invoicesKeys.detail(invoiceId)
  );

  const listQueries = queryClient.getQueriesData<InvoiceListResponse>({
    queryKey: invoicesKeys.lists()
  });
  const previousLists = listQueries.map(
    ([key, data]) =>
      [key, data] as [readonly unknown[], InvoiceListResponse | undefined]
  );

  let paidAmount = 0;
  let balance = 0;
  let paymentsCount = 0;

  if (previousDetail) {
    paidAmount = parseNumeric(previousDetail.paidAmount);
    balance = parseNumeric(previousDetail.balance);
    paymentsCount = previousDetail.payments?.length ?? 0;
  } else {
    for (const [, listData] of listQueries) {
      const item = listData?.data.find((inv) => inv.id === invoiceId);
      if (item) {
        paidAmount = parseNumeric(item.paidAmount);
        balance = parseNumeric(item.balance);
        break;
      }
    }
  }

  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((invoice) => {
          if (invoice.id !== invoiceId) return invoice;

          return { ...invoice, status: 'cancelled' as const };
        })
      };
    }
  );

  if (previousDetail) {
    queryClient.setQueryData<InvoiceResponse>(invoicesKeys.detail(invoiceId), {
      ...previousDetail,
      status: 'cancelled'
    });
  }

  let previousDashboardStats: DashboardStatsResponse | undefined;

  if (paidAmount > 0 || balance > 0) {
    previousDashboardStats = await optimisticallyReduceRevenueAndOutstanding(
      queryClient,
      paidAmount,
      balance,
      paymentsCount,
      balance > 0 ? 1 : 0
    );
  }

  return {
    previousLists,
    previousDetail,
    previousDashboardStats
  };
}

export function onErrorCancelInvoice(
  queryClient: QueryClient,
  invoiceId: string,
  context: CancelInvoiceOptimisticContext | undefined
): void {
  if (!context) return;

  for (const [key, data] of context.previousLists) {
    queryClient.setQueryData(key, data);
  }

  if (context.previousDetail) {
    queryClient.setQueryData(
      invoicesKeys.detail(invoiceId),
      context.previousDetail
    );
  }

  restoreDashboardStats(queryClient, context.previousDashboardStats);
}

export interface DeletePaymentOptimisticContext {
  previousLists: [readonly unknown[], InvoiceListResponse | undefined][];
  previousDetail: InvoiceResponse | undefined;
  previousDashboardStats: DashboardStatsResponse | undefined;
}

export async function onMutateDeletePayment(
  queryClient: QueryClient,
  invoiceId: string,
  paymentId: string
): Promise<DeletePaymentOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: invoicesKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: invoicesKeys.detail(invoiceId)
  });

  const previousDetail = queryClient.getQueryData<InvoiceResponse>(
    invoicesKeys.detail(invoiceId)
  );

  const listQueries = queryClient.getQueriesData<InvoiceListResponse>({
    queryKey: invoicesKeys.lists()
  });
  const previousLists = listQueries.map(
    ([key, data]) =>
      [key, data] as [readonly unknown[], InvoiceListResponse | undefined]
  );

  let refundAmount = 0;

  if (previousDetail) {
    const payment = previousDetail.payments?.find((p) => p.id === paymentId);
    if (payment) {
      refundAmount = parseNumeric(String(payment.amount));
    }

    const newPaidAmount =
      parseNumeric(previousDetail.paidAmount) - refundAmount;
    const newBalance = parseNumeric(previousDetail.balance) + refundAmount;
    const newStatus: InvoiceResponse['status'] =
      newPaidAmount <= 0 ? 'pending' : 'partial';

    queryClient.setQueryData<InvoiceResponse>(invoicesKeys.detail(invoiceId), {
      ...previousDetail,
      paidAmount: String(Math.max(0, newPaidAmount)),
      balance: String(newBalance),
      status: newStatus,
      payments: previousDetail.payments?.filter((p) => p.id !== paymentId)
    });
  }

  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((invoice) => {
          if (invoice.id !== invoiceId) return invoice;

          const newPaid = parseNumeric(invoice.paidAmount) - refundAmount;
          const newBal = parseNumeric(invoice.balance) + refundAmount;

          return {
            ...invoice,
            paidAmount: String(Math.max(0, newPaid)),
            balance: String(newBal),
            status: (newPaid <= 0
              ? 'pending'
              : 'partial') as InvoiceListItem['status']
          };
        })
      };
    }
  );

  let previousDashboardStats: DashboardStatsResponse | undefined;

  if (refundAmount > 0) {
    previousDashboardStats = await optimisticallyAdjustOutstandingAmount(
      queryClient,
      refundAmount
    );
  }

  return {
    previousLists,
    previousDetail,
    previousDashboardStats
  };
}

export function onErrorDeletePayment(
  queryClient: QueryClient,
  invoiceId: string,
  context: DeletePaymentOptimisticContext | undefined
): void {
  if (!context) return;

  for (const [key, data] of context.previousLists) {
    queryClient.setQueryData(key, data);
  }

  if (context.previousDetail) {
    queryClient.setQueryData(
      invoicesKeys.detail(invoiceId),
      context.previousDetail
    );
  }

  restoreDashboardStats(queryClient, context.previousDashboardStats);
}

export interface UpdatePaymentOptimisticContext {
  previousLists: [readonly unknown[], InvoiceListResponse | undefined][];
  previousDetail: InvoiceResponse | undefined;
  previousDashboardStats: DashboardStatsResponse | undefined;
}

export async function onMutateUpdatePayment(
  queryClient: QueryClient,
  invoiceId: string,
  paymentId: string,
  newAmount: number
): Promise<UpdatePaymentOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: invoicesKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: invoicesKeys.detail(invoiceId)
  });

  const previousDetail = queryClient.getQueryData<InvoiceResponse>(
    invoicesKeys.detail(invoiceId)
  );

  const listQueries = queryClient.getQueriesData<InvoiceListResponse>({
    queryKey: invoicesKeys.lists()
  });
  const previousLists = listQueries.map(
    ([key, data]) =>
      [key, data] as [readonly unknown[], InvoiceListResponse | undefined]
  );

  let amountDifference = 0;

  if (previousDetail) {
    const payment = previousDetail.payments?.find((p) => p.id === paymentId);
    if (payment) {
      const oldAmount = parseNumeric(String(payment.amount));
      amountDifference = newAmount - oldAmount;
    }

    const newPaidAmount =
      parseNumeric(previousDetail.paidAmount) + amountDifference;
    const newBalance = parseNumeric(previousDetail.balance) - amountDifference;
    const totalAmount = parseNumeric(previousDetail.totalAmount);
    const newStatus: InvoiceResponse['status'] =
      newBalance <= 0 && newPaidAmount >= totalAmount ? 'paid' : 'partial';

    queryClient.setQueryData<InvoiceResponse>(invoicesKeys.detail(invoiceId), {
      ...previousDetail,
      paidAmount: String(Math.max(0, newPaidAmount)),
      balance: String(Math.max(0, newBalance)),
      status: newStatus,
      payments: previousDetail.payments?.map((p) =>
        p.id === paymentId ? { ...p, amount: String(newAmount) } : p
      )
    });
  }

  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((invoice) => {
          if (invoice.id !== invoiceId) return invoice;

          const newPaid = parseNumeric(invoice.paidAmount) + amountDifference;
          const newBal = parseNumeric(invoice.balance) - amountDifference;
          const total = parseNumeric(invoice.totalAmount);

          return {
            ...invoice,
            paidAmount: String(Math.max(0, newPaid)),
            balance: String(Math.max(0, newBal)),
            status: (newBal <= 0 && newPaid >= total
              ? 'paid'
              : 'partial') as InvoiceListItem['status']
          };
        })
      };
    }
  );

  let previousDashboardStats: DashboardStatsResponse | undefined;

  if (amountDifference !== 0) {
    previousDashboardStats = await optimisticallyAdjustOutstandingAmount(
      queryClient,
      -amountDifference
    );
  }

  return {
    previousLists,
    previousDetail,
    previousDashboardStats
  };
}

export function onErrorUpdatePayment(
  queryClient: QueryClient,
  invoiceId: string,
  context: UpdatePaymentOptimisticContext | undefined
): void {
  if (!context) return;

  for (const [key, data] of context.previousLists) {
    queryClient.setQueryData(key, data);
  }

  if (context.previousDetail) {
    queryClient.setQueryData(
      invoicesKeys.detail(invoiceId),
      context.previousDetail
    );
  }

  restoreDashboardStats(queryClient, context.previousDashboardStats);
}

const PATIENT_INVOICES_LIST_INCLUDE = 'payments,visitDetails' as const;

export function refetchPatientInvoicesWithVisitDetails(
  queryClient: QueryClient,
  patientId: string
): Promise<InvoiceListResponse> {
  return queryClient.fetchQuery({
    ...invoicesQueryOptions.list({
      patientId,
      include: PATIENT_INVOICES_LIST_INCLUDE
    }),
    staleTime: 0
  });
}

export function mergeOptimisticPatientInvoicesFromVisits(
  queryClient: QueryClient,
  patientId: string,
  visits: VisitResponse[]
): void {
  const listKey = invoicesKeys.list({
    patientId,
    include: PATIENT_INVOICES_LIST_INCLUDE
  });

  queryClient.setQueryData<InvoiceListResponse>(listKey, (old) => {
    if (!old) return old;

    let data = [...old.data];

    for (const visit of visits) {
      if (!visit.invoiceId) continue;

      const total = parseNumeric(visit.totalPrice);
      const paid = parseNumeric(visit.invoicePaidAmount ?? 0);
      const balance = Math.max(0, total - paid);
      const row: InvoiceListItem = {
        id: visit.invoiceId,
        invoiceNumber: '0',
        patientId: visit.patientId,
        organizationId: visit.organizationId,
        visitId: visit.id,
        treatmentPlanId: visit.treatmentPlanId ?? null,
        title: visit.title ?? '',
        totalAmount: String(total),
        paidAmount: String(paid),
        balance: String(balance),
        status: (visit.invoiceStatus ?? 'draft') as InvoiceListItem['status'],
        billingTargetType: visit.treatmentPlanId ? 'treatment_plan' : 'visit',
        visitDetails: {
          id: visit.id,
          title: visit.title ?? null,
          dentistName: visit.dentistName ?? null
        },
        treatments: visit.toothTreatments.map((t) => ({
          id: t.id,
          treatmentName: t.treatmentName,
          toothNumber: t.toothNumber,
          effectivePrice: String(t.effectivePrice)
        })),
        payments: [],
        createdAt: visit.createdAt,
        updatedAt: visit.updatedAt
      };

      const idx = data.findIndex((item) => item.id === visit.invoiceId);
      if (idx >= 0) {
        data[idx] = { ...data[idx], ...row };
      } else {
        data = [row, ...data];
      }
    }

    return {
      ...old,
      data
    };
  });
}

export function mergeOptimisticPatientInvoiceFromCreatedTreatmentPlan(
  queryClient: QueryClient,
  patientId: string,
  plan: CreateTreatmentPlanResponse
): void {
  if (!plan.invoice) return;

  const inv = plan.invoice;
  const listKey = invoicesKeys.list({
    patientId,
    include: PATIENT_INVOICES_LIST_INCLUDE
  });

  queryClient.setQueryData<InvoiceListResponse>(listKey, (old) => {
    if (!old) return old;

    const row: InvoiceListItem = {
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      patientId: plan.patientId,
      organizationId: plan.organizationId,
      visitId: null,
      treatmentPlanId: plan.id,
      title: plan.title,
      totalAmount: inv.totalAmount,
      paidAmount: inv.paidAmount,
      balance: inv.balance,
      status: inv.status,
      billingTargetType: 'treatment_plan',
      treatmentPlan: { id: plan.id, title: plan.title },
      payments: [],
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt
    };

    const data = [...old.data];
    const idx = data.findIndex((item) => item.id === inv.id);
    if (idx >= 0) {
      data[idx] = { ...data[idx], ...row };
    } else {
      data.unshift(row);
    }

    return {
      ...old,
      data
    };
  });
}
