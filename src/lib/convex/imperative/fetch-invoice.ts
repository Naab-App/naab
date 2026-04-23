import type { InvoiceResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';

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

  return (await convexClient.query(convexApi.invoices.getDetailed, {
    clinicId: active.id,
    invoiceId
  })) as InvoiceResponse;
}
