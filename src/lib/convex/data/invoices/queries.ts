import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

const invoiceListIds = {
  clinicId: 'clinics',
  patientId: 'patients'
} as const;

export const queries = {
  list: makeConvexQuery(convexApi.invoices.listDetailedPage, {
    ids: invoiceListIds
  }),

  detail: makeConvexIdQuery(
    convexApi.invoices.getDetailed,
    'invoiceId',
    'invoices'
  )
};

export const toInvoiceListRequestArgs = queries.list.args;
export const toInvoiceRequestArgs = queries.detail.args;
