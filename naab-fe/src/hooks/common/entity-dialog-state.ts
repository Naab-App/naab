import { useCallback, useState } from 'react';

export function useEntityDialogState<T>() {
  const [item, setItem] = useState<T | null>(null);
  const open = useCallback((nextItem: T) => setItem(nextItem), []);
  const close = useCallback(() => setItem(null), []);

  return { isOpen: item !== null, item, open, close };
}
