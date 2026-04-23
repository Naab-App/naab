import { StockDialogs } from '@/components/dialogts/pages/_app/stock/stock-dialog/stock-dialogs';
import { StockTable } from '@/components/pages/_app/stock/stock-table';
import { useStockPage } from '@/hooks/pages/_app/stock-page';

export function StockPage() {
  const { restockDialog, ...stockTablePage } = useStockPage();

  return (
    <>
      <StockTable {...stockTablePage} />
      <StockDialogs restockDialog={restockDialog} />
    </>
  );
}
