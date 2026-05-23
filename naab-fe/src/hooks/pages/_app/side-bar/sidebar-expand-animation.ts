import { useEffect, useRef } from 'react';

export function useSidebarExpandAnimation(isOpen: boolean) {
  const hasBeenCollapsedRef = useRef(false);
  const prevIsOpenRef = useRef(isOpen);

  useEffect(() => {
    if (prevIsOpenRef.current && !isOpen) {
      hasBeenCollapsedRef.current = true;
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen]);

  return hasBeenCollapsedRef.current && isOpen;
}
