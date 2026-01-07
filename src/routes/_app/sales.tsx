import { createFileRoute } from '@tanstack/react-router';

import { salesStatsQueryOptions } from '@/api/dashboard';
import { invoicesListQueryOptions } from '@/api/invoices';
import { SalesPage } from '@/pages/_app/sales';
import { salesSearchSchema } from '@/schemas/routes/_app/sales';

export const Route = createFileRoute('/_app/sales')({
  beforeLoad: async (options) => {
    const { context } = options;
    await Promise.all([
      context.queryClient.ensureQueryData(invoicesListQueryOptions()),
      context.queryClient.ensureQueryData(salesStatsQueryOptions())
    ]);
  },
  component: SalesPage,
  validateSearch: salesSearchSchema
});
