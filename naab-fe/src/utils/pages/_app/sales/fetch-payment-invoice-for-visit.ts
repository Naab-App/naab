import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import { toInvoiceRequestArgs } from '@/lib/convex/data/invoices/queries';
import type { InvoiceResponse } from '@/lib/convex/data/invoices/types';
import { queries as treatmentPlanQueries } from '@/lib/convex/data/treatment-plans/queries';

export interface FetchPaymentInvoiceForVisitSource {
  invoiceId?: string | null;
  treatmentPlanId?: string | null;
}

export async function fetchPaymentInvoiceForVisit(
  source: FetchPaymentInvoiceForVisitSource
): Promise<InvoiceResponse | null> {
  let invoiceId = source.invoiceId ?? null;

  if (source.treatmentPlanId) {
    const plan = await requireConvexClient().query(
      convexApi.treatmentPlans.getDetailed,
      treatmentPlanQueries.detail.args(source.treatmentPlanId)
    );
    const planInvoiceId = plan?.invoice?.id ?? null;
    if (planInvoiceId) {
      invoiceId = planInvoiceId;
    }
  }

  if (!invoiceId) {
    return null;
  }

  return await requireConvexClient().query(
    convexApi.invoices.getDetailed,
    toInvoiceRequestArgs(invoiceId)
  );
}
