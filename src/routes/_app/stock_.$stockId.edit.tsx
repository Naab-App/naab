import { createFileRoute } from '@tanstack/react-router';
import { StockEditPage } from '@/pages/_app/stock-edit';
import { loader } from '@/utils/pages/_app/stock-edit';

export const Route = createFileRoute('/_app/stock_/$stockId/edit')({
  loader: (ctx) => loader(ctx),
  component: StockEditPage
});
