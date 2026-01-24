import { salesStatsQueryOptions } from '@/api/dashboard/query-options';
import { invoicesListQueryOptions } from '@/api/invoices/query-options';
import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute } from '@tanstack/react-router';

import { SalesPage } from '@/pages/_app/sales';

export const Route = createFileRoute('/_app/sales')({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.prefetchQuery(salesStatsQueryOptions()),
      context.queryClient.prefetchQuery(invoicesListQueryOptions())
    ]);
  },
  component: SalesPage,
  validateSearch: salesSearchSchema
});
