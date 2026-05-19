import { createFileRoute } from '@tanstack/react-router';
import { StockEditPage } from '@/pages/_app/stock-edit';
import { assertConvexIdParam } from '@/utils/core/convex/convex-route-params';

export const Route = createFileRoute('/_app/stock_/$stockId/edit')({
  component: StockEditPage,
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'stockId');
  }
});
