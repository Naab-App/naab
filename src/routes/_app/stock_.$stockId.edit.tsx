import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/stock-edit';

export const Route = createFileRoute('/_app/stock_/$stockId/edit')({
  loader: (ctx) => loader(ctx),
  component: lazyRouteComponent(
    () => import('@/pages/_app/stock-edit'),
    'StockEditPage'
  )
});
