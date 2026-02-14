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
