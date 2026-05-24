import type { Expense } from '@/lib/convex/data/clinic';
import { useEntityDialogState } from '@/hooks/common/entity-dialog-state';

export type ExpenseDetailDialogHook = ReturnType<typeof useExpenseDetailDialog>;

export function useExpenseDetailDialog() {
  const entityDialogState = useEntityDialogState<Expense>();

  return {
    isOpen: entityDialogState.isOpen,
    expense: entityDialogState.item,
    openDialog: entityDialogState.open,
    closeDialog: entityDialogState.close
  };
}
