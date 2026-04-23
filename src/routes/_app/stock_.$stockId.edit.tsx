import { isLikelyConvexDocumentId } from '@/lib/convex/convex-ids';
import {
  createFileRoute,
  lazyRouteComponent,
  notFound
} from '@tanstack/react-router';

export const Route = createFileRoute('/_app/stock_/$stockId/edit')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/stock-edit'),
    'StockEditPage'
  ),
  beforeLoad: ({ params }) => {
    if (!isLikelyConvexDocumentId(params.stockId)) {
      throw notFound();
    }
  }
});
