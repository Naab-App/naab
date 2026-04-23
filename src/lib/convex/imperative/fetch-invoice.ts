import type { InvoiceResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';

export async function fetchInvoiceDetails(
  invoiceId: string
): Promise<InvoiceResponse> {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  const active = await convexClient.query(convexApi.clinics.getActive, {});
  if (!active) {
    throw new Error('No active clinic selected');
  }

  return (await convexClient.query(
    convexApi.invoices.getDetailed,
    castConvexArgs<FunctionArgs<typeof convexApi.invoices.getDetailed>>({
      clinicId: active.id,
      invoiceId
    })
  )) as InvoiceResponse;
}
