import { createFileRoute } from '@tanstack/react-router';

import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { StockEditPage } from '@/pages/_app/stock-edit';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/stock_/$stockId/edit')({
  loader: withRouteErrorHandling<{ params: { stockId: string } }>(
    async ({ params }) => {
      await Promise.all([
        queryClient.ensureQueryData(
          api.stock.queryOptions.detail(params.stockId)
        ),
        queryClient.ensureQueryData(api.stock.queryOptions.categories()),
        queryClient.ensureQueryData(api.stock.queryOptions.vendors()),
        queryClient.ensureQueryData(api.branches.queryOptions.list())
      ]);
    }
  ),
  component: StockEditPage
});
