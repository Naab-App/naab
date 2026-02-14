import { createFileRoute } from '@tanstack/react-router';
import { StockNewPage } from '@/pages/_app/stock-new';
import { loader } from '@/utils/pages/_app/stock-new';

export const Route = createFileRoute('/_app/stock_/new')({
  loader,
  component: StockNewPage
});
