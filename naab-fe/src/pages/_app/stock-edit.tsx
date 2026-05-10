import { hooks as stockHooks } from '@/lib/convex/data/stock';
import { useParams } from '@tanstack/react-router';
import { StockFormPage } from '@/components/pages/_app/stock/stock-form/stock-form-page';

export function StockEditPage() {
  const { stockId } = useParams({ from: '/_app/stock_/$stockId/edit' });
  const stockItemQuery = stockHooks.useGetStockItem(stockId, {
    enabled: !!stockId
  });
  if (stockItemQuery.data === null || stockItemQuery.data === undefined) {
    return null;
  }

  return <StockFormPage mode="edit" stockItem={stockItemQuery.data} />;
}
