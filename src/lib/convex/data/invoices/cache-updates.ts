import { api as convexApi } from '@/lib/convex/api';
import {
  removeEntityFromConvexListQueries,
  syncEntityInConvexListQueries
} from '@/lib/convex/cache-updates';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import type {
  InvoiceListItem,
  InvoiceResponse
} from '@/lib/convex/data/invoices/types';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const INVOICE_LIST_QUERY_NAME = getFunctionName(
  convexApi.invoices.listDetailedPage
);

export function syncInvoiceToCache(
  queryClient: QueryClient,
  invoice: InvoiceResponse
) {
  queryClient.setQueryData(invoiceQueries.detail(invoice.id).queryKey, invoice);
  syncEntityInConvexListQueries<InvoiceListItem>(
    queryClient,
    INVOICE_LIST_QUERY_NAME,
    invoice
  );
}

export function removeInvoiceFromCache(
  queryClient: QueryClient,
  invoiceId: string
) {
  queryClient.removeQueries({
    queryKey: invoiceQueries.detail(invoiceId).queryKey,
    exact: true
  });
  removeEntityFromConvexListQueries<InvoiceListItem>(
    queryClient,
    INVOICE_LIST_QUERY_NAME,
    invoiceId
  );
}
