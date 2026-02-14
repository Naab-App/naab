import { stockSearchSchema } from '@/schemas/routes/_app/stock';
import { createFileRoute } from '@tanstack/react-router';
import { StockPage } from '@/pages/_app/stock';
import { loader } from '@/utils/pages/_app/stock';

export const Route = createFileRoute('/_app/stock')({
  validateSearch: stockSearchSchema,
  loaderDeps: ({ search }) => ({
    branchId: search.branchId
  }),
  loader: (ctx) => loader(ctx),
  component: StockPage
});
