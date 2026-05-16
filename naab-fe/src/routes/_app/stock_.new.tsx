import { createFileRoute } from '@tanstack/react-router';
import { StockNewPage } from '@/pages/_app/stock-new';
import { createStaticRouteDataLoader } from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/stock_/new')({
  component: StockNewPage,
  loader: createStaticRouteDataLoader('/stock/new')
});
