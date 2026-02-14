import { stockSearchSchema } from '@/schemas/routes/_app/stock';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/stock';

export const Route = createFileRoute('/_app/stock')({
  validateSearch: stockSearchSchema,
  loaderDeps: ({ search }) => ({
    branchId: search.branchId
  }),
  loader: (ctx) => loader(ctx),
  component: lazyRouteComponent(() => import('@/pages/_app/stock'), 'StockPage')
});
