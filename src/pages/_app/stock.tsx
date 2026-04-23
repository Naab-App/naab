import { RestockDialog } from '@/components/dialogts/pages/_app/stock/restock-dialog/restock-dialog';
import { StockTable } from '@/components/pages/_app/stock/stock-table/stock-table';
import { useStockPage } from '@/hooks/pages/_app/stock-page';

export function StockPage() {
  const { restockDialog, ...stockTablePage } = useStockPage();

  return (
    <>
      <StockTable {...stockTablePage} />
      <RestockDialog restockDialog={restockDialog} />
    </>
  );
}
