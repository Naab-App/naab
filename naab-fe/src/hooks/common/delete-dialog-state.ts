import { useCallback, useState } from 'react';

interface DeleteDialogState<T> {
  isOpen: boolean;
  items: T[];
  open: (items: T[]) => void;
  close: () => void;
  confirm: () => void;
}

const EMPTY_ARRAY: never[] = [];

export function useDeleteDialogState<T>(
  onDelete: (items: T[]) => void
): DeleteDialogState<T> {
  const [pendingItems, setPendingItems] = useState<T[]>(EMPTY_ARRAY);

  const open = useCallback((items: T[]) => {
    if (items.length === 0) return;
    setPendingItems(items);
  }, []);

  const close = useCallback(() => {
    setPendingItems(EMPTY_ARRAY);
  }, []);

  const confirm = useCallback(() => {
    if (pendingItems.length === 0) return;

    const itemsToDelete = pendingItems;
    setPendingItems(EMPTY_ARRAY);
    onDelete(itemsToDelete);
  }, [onDelete, pendingItems]);

  return {
    isOpen: pendingItems.length > 0,
    items: pendingItems,
    open,
    close,
    confirm
  };
}
