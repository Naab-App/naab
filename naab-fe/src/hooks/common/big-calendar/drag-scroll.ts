import { useEffect } from 'react';

export function useDragScroll(
  isDraggingEvent: boolean,
  rootRef: React.RefObject<HTMLDivElement | null>
) {
  useEffect(() => {
    if (!isDraggingEvent) return;

    const handleWheel = (event: WheelEvent) => {
      const rootElement = rootRef.current;
      if (!rootElement) return;

      const viewports = Array.from(
        rootElement.querySelectorAll<HTMLElement>(
          '[data-slot="scroll-area-viewport"]'
        )
      );

      if (viewports.length === 0) return;

      const viewport = viewports.find((candidate) => {
        const rect = candidate.getBoundingClientRect();

        return (
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom
        );
      });

      if (!viewport) return;

      const canScrollY = viewport.scrollHeight > viewport.clientHeight;
      const canScrollX = viewport.scrollWidth > viewport.clientWidth;

      if (!canScrollY && !canScrollX) return;

      if (canScrollY && event.deltaY !== 0) {
        viewport.scrollTop += event.deltaY;
      }

      if (canScrollX) {
        const horizontalDelta =
          event.deltaX !== 0 ? event.deltaX : event.shiftKey ? event.deltaY : 0;

        if (horizontalDelta !== 0) {
          viewport.scrollLeft += horizontalDelta;
        }
      }

      event.preventDefault();
    };

    window.addEventListener('wheel', handleWheel, {
      capture: true,
      passive: false
    });

    return () => {
      window.removeEventListener('wheel', handleWheel, true);
    };
  }, [isDraggingEvent, rootRef]);

  useEffect(() => {
    if (!isDraggingEvent) return;

    const EDGE_ZONE = 40;
    const MAX_SPEED = 10;

    let lastTouchX = -1;
    let lastTouchY = -1;
    let rafId: number | null = null;

    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) {
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
      }
    };

    const tick = () => {
      if (lastTouchX >= 0 && lastTouchY >= 0) {
        const root = rootRef.current;
        if (root) {
          const viewports = root.querySelectorAll<HTMLElement>(
            '[data-slot="scroll-area-viewport"]'
          );

          for (const viewport of viewports) {
            if (viewport.scrollWidth <= viewport.clientWidth) continue;

            const rect = viewport.getBoundingClientRect();
            if (lastTouchY < rect.top || lastTouchY > rect.bottom) continue;

            const distLeft = lastTouchX - rect.left;
            const distRight = rect.right - lastTouchX;

            if (distLeft >= 0 && distLeft < EDGE_ZONE) {
              const ratio = 1 - distLeft / EDGE_ZONE;
              viewport.scrollBy({ left: -Math.ceil(MAX_SPEED * ratio) });
            } else if (distRight >= 0 && distRight < EDGE_ZONE) {
              const ratio = 1 - distRight / EDGE_ZONE;
              viewport.scrollBy({ left: Math.ceil(MAX_SPEED * ratio) });
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('touchmove', onTouchMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('touchmove', onTouchMove);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isDraggingEvent, rootRef]);
}
