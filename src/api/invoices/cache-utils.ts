import type { QueryClient } from '@tanstack/react-query';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { invalidateSalesRelatedStats } from '../dashboard/cache-utils';
import { patientsKeys } from '../patients/keys';
import { treasuryKeys } from '../treasury/keys';
import { visitsKeys } from '../visits/keys';
import { invoicesKeys } from './keys';
import type {
  CreateInvoiceRequest,
  InvoiceListResponse,
  InvoiceResponse,
  UpdateInvoiceRequest
} from './types';

export type InvoiceOptimisticContext = OptimisticContext<
  InvoiceResponse,
  InvoiceListResponse
>;

type InvoiceListItem = InvoiceListResponse['data'][number];

function normalizeAmount(value: number | string | null | undefined): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = parseFloat(value);

    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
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

export const onMutateCreateInvoice = cacheUtils.onMutateCreate;
export const onMutateUpdateInvoice = cacheUtils.onMutateUpdate;
export const onMutateDeleteInvoice = cacheUtils.onMutateDelete;
export const onErrorInvoice = cacheUtils.onError;

export interface AddPaymentOptimisticContext {
  previousLists: [readonly unknown[], InvoiceListResponse | undefined][];
  previousDetail: InvoiceResponse | undefined;
}

export async function onMutateAddPayment(
  queryClient: QueryClient,
  invoiceId: string,
  paymentAmount: number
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

  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((invoice) => {
          if (invoice.id !== invoiceId) return invoice;

          const newPaidAmount =
            normalizeAmount(invoice.paidAmount) + paymentAmount;
          const newBalance = Math.max(
            0,
            normalizeAmount(invoice.balance) - paymentAmount
          );
          const newStatus: InvoiceListItem['status'] =
            newBalance <= 0 ? 'paid' : 'partial';

          return {
            ...invoice,
            paidAmount: newPaidAmount,
            balance: newBalance,
            status: newStatus
          };
        })
      };
    }
  );

  if (previousDetail) {
    const newPaidAmount =
      normalizeAmount(previousDetail.paidAmount) + paymentAmount;
    const newBalance = Math.max(
      0,
      normalizeAmount(previousDetail.balance) - paymentAmount
    );
    const newStatus: InvoiceResponse['status'] =
      newBalance <= 0 ? 'paid' : 'partial';

    queryClient.setQueryData<InvoiceResponse>(
      invoicesKeys.detail(invoiceId),
      {
        ...previousDetail,
        paidAmount: newPaidAmount,
        balance: newBalance,
        status: newStatus
      }
    );
  }

  return { previousLists, previousDetail };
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
