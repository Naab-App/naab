import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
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
      <DeferredLazyRender isOpen={restockDialog.isOpen} keepMountedAfterOpen>
        <LazyRestockDialog restockDialog={restockDialog} />
      </DeferredLazyRender>
    </>
  );
}
