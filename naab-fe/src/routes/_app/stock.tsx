import { stockSearchSchema } from '@/schemas/routes/_app/stock';
import { createFileRoute } from '@tanstack/react-router';
import { StockPage } from '@/pages/_app/stock';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/stock')({
  validateSearch: stockSearchSchema,
  component: StockPage,
  loader: createStaticRouteDataLoader('/stock'),
  loaderDeps: staticRouteDataLoaderDeps
});
