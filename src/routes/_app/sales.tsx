import { salesStatsQueryOptions } from '@/api/dashboard/query-options';
import { invoicesListQueryOptions } from '@/api/invoices/query-options';
import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute } from '@tanstack/react-router';

import { SalesPage } from '@/pages/_app/sales';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/sales')({
  loader: withRouteErrorHandling(async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(salesStatsQueryOptions()),
      context.queryClient.ensureQueryData(
        invoicesListQueryOptions({ include: 'payments,appointments' })
      )
    ]);
  }),
  component: SalesPage,
  validateSearch: salesSearchSchema
});
