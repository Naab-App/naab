import type { InvoiceResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { requireConvexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';

export async function fetchInvoiceDetails(
  invoiceId: string
): Promise<InvoiceResponse> {
  const client = requireConvexClient();
  const active = await client.query(convexApi.clinics.getActive, {});
  if (!active) {
    throw new Error('No active clinic selected');
  }

  return (await client.query(
    convexApi.invoices.getDetailed,
    castConvexArgs<FunctionArgs<typeof convexApi.invoices.getDetailed>>({
      clinicId: active.id,
      invoiceId
    })
  )) as InvoiceResponse;
}
