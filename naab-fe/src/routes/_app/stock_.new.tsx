import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/stock_/new')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/stock-new'),
    'StockNewPage'
  )
});
