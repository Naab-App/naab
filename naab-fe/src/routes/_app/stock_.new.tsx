import { createFileRoute } from '@tanstack/react-router';
import { StockNewPage } from '@/pages/_app/stock-new';

export const Route = createFileRoute('/_app/stock_/new')({
  component: StockNewPage
});
