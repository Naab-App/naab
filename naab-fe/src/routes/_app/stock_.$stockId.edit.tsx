import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { assertConvexIdParam } from '@/utils/core/convex-route-params';

export const Route = createFileRoute('/_app/stock_/$stockId/edit')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/stock-edit'),
    'StockEditPage'
  ),
  beforeLoad: ({ params }) => {
    assertConvexIdParam(params, 'stockId');
  }
});
