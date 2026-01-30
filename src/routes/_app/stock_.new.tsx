import { branchesListQueryOptions } from '@/api/branches';
import { stockCategoriesQueryOptions, stockVendorsQueryOptions } from '@/api/stock';
import { createFileRoute } from '@tanstack/react-router';

import { StockNewPage } from '@/pages/_app/stock-new';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/stock_/new')({
  loader: withRouteErrorHandling(async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(stockCategoriesQueryOptions()),
      context.queryClient.ensureQueryData(stockVendorsQueryOptions()),
      context.queryClient.ensureQueryData(branchesListQueryOptions())
    ]);
  }),
  component: StockNewPage
});
