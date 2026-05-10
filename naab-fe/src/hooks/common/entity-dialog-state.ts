import { useCallback, useState } from 'react';

export interface EntityDialogState<T> {
  isOpen: boolean;
  item: T | null;
  open: (item: T) => void;
  close: () => void;
}

/**
 * Manages the open/closed state of a dialog whose payload is a single item.
 *
 * The dialog is open when an item is set and closed when the item is null. This
 * keeps a single source of truth so consumers never have to reason about an
 * `isOpen` flag and a stale `selectedItem` falling out of sync.
 */
export function useEntityDialogState<T>(): EntityDialogState<T> {
  const [item, setItem] = useState<T | null>(null);

  const open = useCallback((nextItem: T) => {
    setItem(nextItem);
  }, []);

  const close = useCallback(() => {
    setItem(null);
  }, []);

  return {
    isOpen: item !== null,
    item,
    open,
    close
  };
}
