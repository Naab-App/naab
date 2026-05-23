import { useState } from 'react';

export function useEntityDialogState<T>() {
  const [item, setItem] = useState<T | null>(null);

  return {
    isOpen: item !== null,
    item,
    open: (nextItem: T) => setItem(nextItem),
    close: () => setItem(null)
  };
}
