import {
  createContext,
  useCallback,
  useContext,
  useRef
} from 'react';
import {
  type FloatingSlabState,
  getFloatingSlabLayout
} from '@/components/ui/floating-list-slab';

interface ToothPopoverHighlightContextValue {
  slab: FloatingSlabState | null;
  setSlab: (state: FloatingSlabState | null) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export const ToothPopoverHighlightContext =
  createContext<ToothPopoverHighlightContextValue | null>(null);

export function useToothPopoverHighlight() {
  return useContext(ToothPopoverHighlightContext);
}

export function useToothPopoverItemHighlight(itemKey: string) {
  const toothPopoverHighlight = useToothPopoverHighlight();
  const itemRef = useRef<HTMLButtonElement>(null);

  const onMouseEnter = useCallback(() => {
    if (!toothPopoverHighlight || !itemRef.current) return;

    const container = toothPopoverHighlight.containerRef.current;
    if (!container) return;

    toothPopoverHighlight.setSlab({
      layout: getFloatingSlabLayout(itemRef.current, container),
      itemKey: String(itemKey),
      variant: 'error'
    });
  }, [toothPopoverHighlight, itemKey]);

  return { itemRef, onMouseEnter };
}
