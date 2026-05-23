import { useEffect } from 'react';

const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';
const EDGE_ZONE = 40;
const MAX_SPEED = 10;

function findViewportAtPoint(root: HTMLElement, x: number, y: number) {
  for (const viewport of root.querySelectorAll<HTMLElement>(VIEWPORT_SELECTOR)) {
    const { left, right, top, bottom } = viewport.getBoundingClientRect();
    if (x >= left && x <= right && y >= top && y <= bottom) return viewport;
  }

  return null;
}

function scrollWheel(viewport: HTMLElement, event: WheelEvent) {
  const canScrollY = viewport.scrollHeight > viewport.clientHeight;
  const canScrollX = viewport.scrollWidth > viewport.clientWidth;
  if (!canScrollY && !canScrollX) return false;

  if (canScrollY && event.deltaY !== 0) viewport.scrollTop += event.deltaY;
  if (canScrollX) {
    const dx =
      event.deltaX !== 0 ? event.deltaX : event.shiftKey ? event.deltaY : 0;
    if (dx !== 0) viewport.scrollLeft += dx;
  }

  return true;
}

function scrollTouchEdges(root: HTMLElement, x: number, y: number) {
  for (const viewport of root.querySelectorAll<HTMLElement>(VIEWPORT_SELECTOR)) {
    if (viewport.scrollWidth <= viewport.clientWidth) continue;

    const { left, right, top, bottom } = viewport.getBoundingClientRect();
    if (y < top || y > bottom) continue;

    const distLeft = x - left;
    const distRight = right - x;
    if (distLeft >= 0 && distLeft < EDGE_ZONE) {
      viewport.scrollBy({
        left: -Math.ceil(MAX_SPEED * (1 - distLeft / EDGE_ZONE))
      });
    } else if (distRight >= 0 && distRight < EDGE_ZONE) {
      viewport.scrollBy({
        left: Math.ceil(MAX_SPEED * (1 - distRight / EDGE_ZONE))
      });
    }
  }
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

      const viewport = findViewportAtPoint(root, event.clientX, event.clientY);
      if (!viewport || !scrollWheel(viewport, event)) return;

      event.preventDefault();
    };

    let touchX = -1;
    let touchY = -1;
    let rafId = 0;

    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      touchX = touch.clientX;
      touchY = touch.clientY;
    };

    const tick = () => {
      const root = rootRef.current;
      if (root && touchX >= 0 && touchY >= 0) {
        scrollTouchEdges(root, touchX, touchY);
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('wheel', handleWheel, {
      capture: true,
      passive: false
    });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('wheel', handleWheel, true);
      window.removeEventListener('touchmove', onTouchMove);
      cancelAnimationFrame(rafId);
    };
  }, [isDraggingEvent, rootRef]);
}
