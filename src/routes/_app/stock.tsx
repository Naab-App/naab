import { stockListQueryOptions } from '@/api/stock';
import { stockSearchSchema } from '@/schemas/routes/_app/stock';
import { createFileRoute } from '@tanstack/react-router';

import { StockPage } from '@/pages/_app/stock';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/stock')({
  // TODO: Temporarily disabled branchId filtering until backend fix is deployed
  loader: withRouteErrorHandling(async ({ context }) => {
    await context.queryClient.ensureQueryData(stockListQueryOptions());
  }),
  component: StockPage,
  validateSearch: stockSearchSchema
});
