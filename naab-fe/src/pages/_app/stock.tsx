import { RestockDialog } from '@/components/dialogts/common/restock-dialog/restock-dialog';
import { StockTable } from '@/components/pages/_app/stock/stock-table';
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
