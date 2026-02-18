import type { QueryClient } from '@tanstack/react-query';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { invalidateSalesRelatedStats } from '../dashboard/cache-utils';
import { patientsKeys } from '../patients/keys';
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

function getInvoicePatientId(invoice: InvoiceResponse | undefined): string | null {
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

export const onMutateCreateInvoice = cacheUtils.onMutateCreate;
export const onMutateUpdateInvoice = cacheUtils.onMutateUpdate;
export const onMutateDeleteInvoice = cacheUtils.onMutateDelete;
export const onErrorInvoice = cacheUtils.onError;

export interface AddPaymentOptimisticContext {
  previousLists: [readonly unknown[], InvoiceListResponse | undefined][];
  previousDetail: InvoiceResponse | undefined;
  previousVisits: [readonly unknown[], VisitListResponse | undefined][];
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

  const newStatus: InvoiceResponse['status'] =
    previousDetail && normalizeAmount(previousDetail.balance) - paymentAmount <= 0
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
            normalizeAmount(invoice.paidAmount) + paymentAmount;
          const newBalance = Math.max(
            0,
            normalizeAmount(invoice.balance) - paymentAmount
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
      normalizeAmount(previousDetail.paidAmount) + paymentAmount;
    const newBalance = Math.max(
      0,
      normalizeAmount(previousDetail.balance) - paymentAmount
    );

    queryClient.setQueryData<InvoiceResponse>(
      invoicesKeys.detail(invoiceId),
      {
        ...previousDetail,
        paidAmount: String(newPaidAmount),
        balance: String(newBalance),
        status: newStatus
      }
    );
  }

  const patientId = getInvoicePatientId(previousDetail);
  let previousVisits: [readonly unknown[], VisitListResponse | undefined][] = [];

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
          const filters = query.queryKey[2] as { patientId?: string } | undefined;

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

  return { previousLists, previousDetail, previousVisits };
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
