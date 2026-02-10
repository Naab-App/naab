import { useParams } from '@tanstack/react-router';

import { api } from '@/api';
import { PageLayout } from '@/components/common/page-layout';
import { StockFormPage } from '@/components/pages/_app/stock';

export function StockEditPage() {
  const { stockId } = useParams({ from: '/_app/stock_/$stockId/edit' });
  const { data: stockItem } = api.stock.hooks.useGetStockItem(stockId);

  if (!stockItem) {
    return null;
  }

  return (
    <PageLayout>
      <StockFormPage mode="edit" stockItem={stockItem} />
    </PageLayout>
  );
}
