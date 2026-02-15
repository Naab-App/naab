import * as React from 'react';
import type { Expense } from '@/api/expenses/types';

export type ExpenseDetailDialogHook = ReturnType<typeof useExpenseDetailDialog>;

export function useExpenseDetailDialog() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [expense, setExpense] = React.useState<Expense | null>(null);

  const handleOpen = React.useCallback((data: Expense) => {
    setExpense(data);
    setIsOpen(true);
  }, []);

  const handleClose = React.useCallback(() => {
    setIsOpen(false);
    setExpense(null);
  }, []);

  return {
    isOpen,
    expense,
    isLoading: false,
    handleOpen,
    handleClose
  };
}
