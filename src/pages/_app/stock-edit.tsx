import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import type { Id } from '@convex-be/_generated/dataModel';
import { useParams } from '@tanstack/react-router';
import { StockFormPage } from '@/components/pages/_app/stock/stock-form/stock-form-page';

export function StockEditPage() {
  const { stockId } = useParams({ from: '/_app/stock_/$stockId/edit' });
  const stockItemId = stockId as Id<'stockItems'>;
  const args = !stockId ? ('skip' as const) : { stockItemId };
  const stockItem = useQuery(convexApi.stockItems.getForActiveClinic, args);
  if (stockItem === null || stockItem === undefined) {
    return null;
  }

  return <StockFormPage mode="edit" stockItem={stockItem} />;
}
