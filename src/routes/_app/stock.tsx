import { preloadStockRoute } from '@/lib/routing/app-route-preloaders';
import { stockSearchSchema } from '@/schemas/routes/_app/stock';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/stock')({
  validateSearch: stockSearchSchema,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => preloadStockRoute(context.queryClient, deps),
  component: lazyRouteComponent(() => import('@/pages/_app/stock'), 'StockPage')
});
