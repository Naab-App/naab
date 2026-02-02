import { dashboardKeys } from '@/api/dashboard/keys';
import { patientsKeys } from '@/api/patients/keys';
import { treasuryKeys } from '@/api/treasury/keys';
import { treatmentPlansKeys } from '@/api/treatment-plans/keys';
import type { QueryClient } from '@tanstack/react-query';

import { type OptimisticContext, createCacheUtils } from '../common';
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
export const onMutateInvoiceAction = cacheUtils.onMutateDelete;
export const onErrorInvoice = cacheUtils.onError;

export function onSettledInvoice(
  queryClient: QueryClient,
  invoiceId?: string
): void {
  cacheUtils.onSettled(queryClient, invoiceId);
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.salesStats() });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'cash-flow']
  });
  queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
  queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.lists() });
  queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
}
