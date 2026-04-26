import { Suspense, lazy } from 'react';
import { StockTable } from '@/components/pages/_app/stock/stock-table';
import { useStockPage } from '@/hooks/pages/_app/stock-page';

const LazyRestockDialog = lazy(() =>
  import('@/components/dialogts/common/restock-dialog/restock-dialog').then(
    (module) => ({
      default: module.RestockDialog
    })
  )
);

export function StockPage() {
  const { restockDialog, ...stockTablePage } = useStockPage();

  return (
    <>
      <StockTable {...stockTablePage} />
      <Suspense fallback={null}>
        <LazyRestockDialog restockDialog={restockDialog} />
      </Suspense>
    </>
  );
}
