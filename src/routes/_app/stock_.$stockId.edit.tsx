import { branchesListQueryOptions } from '@/api/branches';
import {
  stockCategoriesQueryOptions,
  stockDetailQueryOptions,
  stockVendorsQueryOptions
} from '@/api/stock';
import { createFileRoute } from '@tanstack/react-router';

import { StockEditPage } from '@/pages/_app/stock-edit';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/stock_/$stockId/edit')({
  loader: withRouteErrorHandling(async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(stockDetailQueryOptions(params.stockId)),
      context.queryClient.ensureQueryData(stockCategoriesQueryOptions()),
      context.queryClient.ensureQueryData(stockVendorsQueryOptions()),
      context.queryClient.ensureQueryData(branchesListQueryOptions())
    ]);
  }),
  component: StockEditPage
});
