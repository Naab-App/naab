import { createFileRoute } from '@tanstack/react-router';
import { StockEditPage } from '@/pages/_app/stock-edit';
import { assertConvexIdParam } from '@/utils/core/convex-route-params';
import { ensureStockEditRouteData } from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/stock_/$stockId/edit')({
  component: StockEditPage,
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'stockId');
  },
  loader: ({ params }) => {
    return ensureStockEditRouteData(params.stockId);
  }
});
