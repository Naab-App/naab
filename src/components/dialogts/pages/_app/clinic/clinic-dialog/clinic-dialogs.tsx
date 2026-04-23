import { ExpenseDetailDialog } from '@/components/dialogts/pages/_app/clinic/clinic-dialog/expense-detail-dialog';
import type { ExpenseDetailDialogHook } from '@/hooks/pages/_app/clinic/expense-detail-dialog';

interface ClinicDialogsProps {
  expenseDetailDialog: ExpenseDetailDialogHook;
}

export function ClinicDialogs(props: ClinicDialogsProps) {
  return (
    <ExpenseDetailDialog expenseDetailDialog={props.expenseDetailDialog} />
  );
}
