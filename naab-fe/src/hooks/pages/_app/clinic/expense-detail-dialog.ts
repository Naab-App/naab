import { useCallback, useState } from 'react';
import type { Expense } from '@/lib/convex/data/clinic';

export type ExpenseDetailDialogHook = ReturnType<typeof useExpenseDetailDialog>;

export function useExpenseDetailDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [expense, setExpense] = useState<Expense | null>(null);

  const handleOpen = useCallback((data: Expense) => {
    setExpense(data);
    setIsOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  return {
    isOpen,
    expense,
    handleOpen,
    handleClose
  };
}
