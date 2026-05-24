import { useCallback, useState } from 'react';

interface DeleteDialogState<T> {
  isOpen: boolean;
  isConfirming: boolean;
  items: T[];
  open: (items: T[]) => void;
  close: () => void;
  confirm: () => void;
}

export function useDeleteDialogState<T>(
  onDelete: (items: T[]) => void | Promise<void>
): DeleteDialogState<T> {
  const [items, setItems] = useState<T[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);

  const open = useCallback((nextItems: T[]) => {
    if (nextItems.length > 0) {
      setItems(nextItems);
    }
  }, []);

  const close = useCallback(() => {
    setItems([]);
  }, []);

  const confirm = useCallback(() => {
    if (!items.length || isConfirming) return;

    const batch = items;
    setIsConfirming(true);

    void (async () => {
      try {
        await onDelete(batch);
        setItems([]);
      } finally {
        setIsConfirming(false);
      }
    })();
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
