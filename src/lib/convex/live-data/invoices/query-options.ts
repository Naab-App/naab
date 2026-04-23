import { queryOptions as tanstackQueryOptions } from '@/lib/convex/live-state';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type { GetInvoicesQueryParams } from '../common/api-types';

export const queryOptions = {
  list: (params?: GetInvoicesQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getInvoices(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  detail: (invoiceId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(invoiceId),
      queryFn: () => functions.getInvoice(invoiceId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: !!invoiceId
    })
};

export const invoicesListQueryOptions = queryOptions.list;
export const invoiceDetailQueryOptions = queryOptions.detail;
