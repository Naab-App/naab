import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { createFileRoute } from '@tanstack/react-router';

import { StockNewPage } from '@/pages/_app/stock-new';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/stock_/new')({
  loader: withRouteErrorHandling(async () => {
    await Promise.all([
      queryClient.ensureQueryData(api.stock.queryOptions.categories()),
      queryClient.ensureQueryData(api.stock.queryOptions.vendors()),
      queryClient.ensureQueryData(api.branches.queryOptions.list())
    ]);
  }),
  component: StockNewPage
});
