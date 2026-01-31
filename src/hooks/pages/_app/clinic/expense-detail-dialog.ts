import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { expenseQueryOptions } from '@/api/expenses';

export function useExpenseDetailDialog() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [expenseId, setExpenseId] = React.useState<string | null>(null);

  const { data: expense, isLoading } = useQuery({
    ...expenseQueryOptions(expenseId ?? ''),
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
    expense,
    isLoading,
    handleOpen,
    handleClose
  };
}
