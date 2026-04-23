import { api } from '@/lib/convex/live-data';
import { useParams } from '@tanstack/react-router';
import { StockFormPage } from '@/components/pages/_app/stock/stock-form/stock-form-page';

export function StockEditPage() {
  const { stockId } = useParams({ from: '/_app/stock_/$stockId/edit' });
  const { data: stockItem } = api.stock.hooks.useGetStockItem(stockId);
  if (!stockItem) {
    return null;
  }

  return <StockFormPage mode="edit" stockItem={stockItem} />;
}
