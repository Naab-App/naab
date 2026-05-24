import { useEffect } from 'react';

const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';

function pointInViewport(viewport: HTMLElement, x: number, y: number) {
  const { left, right, top, bottom } = viewport.getBoundingClientRect();

  return x >= left && x <= right && y >= top && y <= bottom;
}

export function useDragScroll(
  isDraggingEvent: boolean,
  rootRef: React.RefObject<HTMLDivElement | null>
) {
  useEffect(() => {
    if (!isDraggingEvent) return;

    const handleWheel = (event: WheelEvent) => {
      const root = rootRef.current;
      if (!root) return;

      for (const viewport of root.querySelectorAll<HTMLElement>(
        VIEWPORT_SELECTOR
      )) {
        if (!pointInViewport(viewport, event.clientX, event.clientY)) continue;

        const canScrollY = viewport.scrollHeight > viewport.clientHeight;
        const canScrollX = viewport.scrollWidth > viewport.clientWidth;
        if (!canScrollY && !canScrollX) return;

        if (canScrollY && event.deltaY !== 0) viewport.scrollTop += event.deltaY;
        if (canScrollX) {
          const dx =
            event.deltaX !== 0 ? event.deltaX : event.shiftKey ? event.deltaY : 0;
          if (dx !== 0) viewport.scrollLeft += dx;
        }
        event.preventDefault();

        return;
      }
    };

    window.addEventListener('wheel', handleWheel, {
      capture: true,
      passive: false
    });

    return () => {
      window.removeEventListener('wheel', handleWheel, true);
    };
  }, [isDraggingEvent, rootRef]);
}
