import * as React from 'react';

import { api } from '@/api';
import { useQuery } from '@tanstack/react-query';

export function useExpenseDetailDialog() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [expenseId, setExpenseId] = React.useState<string | null>(null);

  const { data: expense, isLoading } = useQuery({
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
    expense,
    isLoading,
    handleOpen,
    handleClose
  };
}
