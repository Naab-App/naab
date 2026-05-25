import { stockSearchSchema } from '@/schemas/routes/_app/stock';
import { createFileRoute } from '@tanstack/react-router';
import { StockPage } from '@/pages/_app/stock';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/stock')({
  // loader: createAppTableRouteLoader('/stock'),
  validateSearch: stockSearchSchema,
  component: StockPage
});
