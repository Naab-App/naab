import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/stock_/$stockId/edit')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/stock-edit'),
    'StockEditPage'
  )
});
