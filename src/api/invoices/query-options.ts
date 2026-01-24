import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { invoicesKeys } from './keys';
import { getInvoiceFn, getInvoicesFn } from './requests';
import type { GetInvoicesQueryParams } from './types';

export function invoicesListQueryOptions(params?: GetInvoicesQueryParams) {
  return queryOptions({
    queryKey: invoicesKeys.list(params),
    queryFn: () => getInvoicesFn(params),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function invoiceDetailQueryOptions(invoiceId: string) {
  return queryOptions({
    queryKey: invoicesKeys.detail(invoiceId),
    queryFn: () => getInvoiceFn(invoiceId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}
