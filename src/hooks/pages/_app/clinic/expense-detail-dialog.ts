import * as React from 'react';
import { api } from '@/api';
import { useQuery } from '@tanstack/react-query';

export type ExpenseDetailDialogHook = ReturnType<typeof useExpenseDetailDialog>;

export function useExpenseDetailDialog() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [expenseId, setExpenseId] = React.useState<string | null>(null);

  const expenseQuery = useQuery({
    ...api.expenses.queryOptions.detail(expenseId ?? ''),
    enabled: !!expenseId && isOpen
  });

  const handleOpen = React.useCallback((id: string) => {
    setExpenseId(id);
    setIsOpen(true);
  }, []);

  const handleClose = React.useCallback(() => {
    setIsOpen(false);
    setExpenseId(null);
  }, []);

  return {
    isOpen,
    expense: expenseQuery.data,
    isLoading: expenseQuery.isLoading,
    handleOpen,
    handleClose
  };
}
