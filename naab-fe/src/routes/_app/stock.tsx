import { stockSearchSchema } from '@/schemas/routes/_app/stock';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/stock')({
  validateSearch: stockSearchSchema,
  component: lazyRouteComponent(() => import('@/pages/_app/stock'), 'StockPage')
});
