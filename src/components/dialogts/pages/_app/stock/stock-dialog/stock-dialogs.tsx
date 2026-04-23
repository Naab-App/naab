import { RestockDialog } from '@/components/dialogts/common/restock-dialog/restock-dialog';
import type { RestockDialogHook } from '@/hooks/pages/_app/stock/restock-dialog';

interface StockDialogsProps {
  restockDialog: RestockDialogHook;
}

export function StockDialogs(props: StockDialogsProps) {
  return <RestockDialog restockDialog={props.restockDialog} />;
}
