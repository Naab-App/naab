import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/stock-new';

export const Route = createFileRoute('/_app/stock_/new')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/stock-new'),
    'StockNewPage'
  )
});
