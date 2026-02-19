import type { QueryClient } from '@tanstack/react-query';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import {
  invalidateSalesRelatedStats,
  optimisticallyAdjustDashboardStats,
  optimisticallyAdjustSalesStats,
  restoreDashboardStats,
  restoreSalesStats
} from '../dashboard/cache-utils';
import type {
  DashboardStatsResponse,
  SalesStatsResponse
} from '../dashboard/types';
import { patientsKeys } from '../patients/keys';
import {
  type TreasuryOptimisticContext,
  optimisticallyAdjustTreasuryTotals,
  restoreTreasuryQueries,
  saveTreasuryQueries
} from '../treasury/cache-utils';
import { treasuryKeys } from '../treasury/keys';
import { visitsKeys } from '../visits/keys';
import type { VisitListResponse } from '../visits/types';
import { invoicesKeys } from './keys';
import type {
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

export interface DentistContext {
  myDentistId: string | null;
  invoiceDentistId: string | null;
  commissionRate: number;
}

export interface AddPaymentOptimisticContext {
  previousLists: [readonly unknown[], InvoiceListResponse | undefined][];
  previousDetail: InvoiceResponse | undefined;
  previousVisits: [readonly unknown[], VisitListResponse | undefined][];
  previousSalesStats: SalesStatsResponse | undefined;
  previousDashboardStats: DashboardStatsResponse | undefined;
  previousTreasury: TreasuryOptimisticContext | undefined;
}

export async function onMutateAddPayment(
  queryClient: QueryClient,
  invoiceId: string,
  paymentAmount: number,
  dentistContext?: DentistContext
): Promise<AddPaymentOptimisticContext> {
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

  const newStatus: InvoiceResponse['status'] =
    previousDetail &&
    parseNumeric(previousDetail.balance) - paymentAmount <= 0
      ? 'paid'
      : 'partial';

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
            status: listStatus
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
      status: newStatus
    });
  }

  const patientId = getInvoicePatientId(previousDetail);
  let previousVisits: [readonly unknown[], VisitListResponse | undefined][] =
    [];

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

            return {
              ...visit,
              invoiceStatus: newStatus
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

  return {
    previousLists,
    previousDetail,
    previousVisits,
    previousSalesStats,
    previousDashboardStats,
    previousTreasury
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

  restoreSalesStats(queryClient, context.previousSalesStats);
  restoreDashboardStats(queryClient, context.previousDashboardStats);
  restoreTreasuryQueries(queryClient, context.previousTreasury);
}

export function onSettledInvoice(
  queryClient: QueryClient,
  invoiceId?: string
): void {
  cacheUtils.onSettled(queryClient, invoiceId);
  invalidateSalesRelatedStats(queryClient);
  queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
  queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
  queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
  queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
}
