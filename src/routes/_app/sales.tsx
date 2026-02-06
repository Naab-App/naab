import { api } from '@/api';
import { salesStatsQueryOptions } from '@/api/dashboard/query-options';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute } from '@tanstack/react-router';

import { SalesPage } from '@/pages/_app/sales';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/sales')({
  loader: withRouteErrorHandling(async () => {
    await Promise.all([
      queryClient.ensureQueryData(salesStatsQueryOptions()),
      queryClient.ensureQueryData(
        api.invoices.queryOptions.list({
          include: 'payments,appointments',
          page: 1,
          limit: 10
        })
      )
    ]);
  }),
  component: SalesPage,
  validateSearch: salesSearchSchema
});
