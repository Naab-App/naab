import { useCallback, useState } from 'react';

interface DeleteDialogState<T> {
  isOpen: boolean;
  isConfirming: boolean;
  items: T[];
  open: (items: T[]) => void;
  close: () => void;
  confirm: () => void;
}

const EMPTY_ITEMS: never[] = [];

export function useDeleteDialogState<T>(
  onDelete: (items: T[]) => void | Promise<void>
): DeleteDialogState<T> {
  const [items, setItems] = useState<T[]>(EMPTY_ITEMS);
  const [isConfirming, setIsConfirming] = useState(false);

  const close = useCallback(() => {
    setItems(EMPTY_ITEMS);
    setIsConfirming(false);
  }, []);

  const open = useCallback((next: T[]) => {
    if (next.length > 0) setItems(next);
  }, []);

  const confirm = useCallback(() => {
    if (items.length === 0 || isConfirming) return;

    const batch = items;
    setIsConfirming(true);

    void Promise.resolve(onDelete(batch))
      .then(() => {
        setItems(EMPTY_ITEMS);
      })
      .finally(() => {
        setIsConfirming(false);
      });
  }, [isConfirming, items, onDelete]);

  return {
    isOpen: items.length > 0,
    isConfirming,
    items,
    open,
    close,
    confirm
  };
}
