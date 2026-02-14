import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { parseISO } from 'date-fns';
import { PIXELS_PER_HOUR } from '@/utils/common/big-calendar';
import { getTimePartsInTimeZone } from '@/utils/common/time-zone';

const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';

function getScrollViewport(
  scrollAreaRef: RefObject<HTMLDivElement | null>
): HTMLElement | null {
  const scrollArea = scrollAreaRef.current;
  if (!scrollArea) return null;

  return scrollArea.querySelector(VIEWPORT_SELECTOR) as HTMLElement | null;
}

function getEventPixelBounds(
  event: CalendarEvent,
  earliestEventHour: number,
  timeZone?: string
): { topPixels: number; bottomPixels: number } {
  const start = parseISO(event.startDate);
  const end = parseISO(event.endDate);

  const startParts = getTimePartsInTimeZone(start, timeZone);
  const endParts = getTimePartsInTimeZone(end, timeZone);
  const startMinutes = startParts.hour * 60 + startParts.minute;
  const endMinutes = endParts.hour * 60 + endParts.minute;
  const firstHourMinutes = earliestEventHour * 60;

  const topPixels = ((startMinutes - firstHourMinutes) / 60) * PIXELS_PER_HOUR;
  const bottomPixels = ((endMinutes - firstHourMinutes) / 60) * PIXELS_PER_HOUR;

  return { topPixels, bottomPixels };
}

interface UseColumnOverflowOptions {
  scrollAreaRef: RefObject<HTMLDivElement | null>;
  eventsByColumnId: Map<string, CalendarEvent[]>;
  earliestEventHour: number;
  headerOffset?: number;
  timeZone?: string;
}

interface ColumnOverflowState {
  columnsWithAbove: Set<string>;
  columnsWithBelow: Set<string>;
}

const EMPTY_STATE: ColumnOverflowState = {
  columnsWithAbove: new Set<string>(),
  columnsWithBelow: new Set<string>()
};

export function useColumnOverflow(
  options: UseColumnOverflowOptions
): ColumnOverflowState {
  const {
    scrollAreaRef,
    eventsByColumnId,
    earliestEventHour,
    headerOffset = 0,
    timeZone
  } = options;

  const [scrollState, setScrollState] = useState({
    scrollTop: 0,
    viewportHeight: 0
  });

  const getViewport = useCallback(
    () => getScrollViewport(scrollAreaRef),
    [scrollAreaRef]
  );

  const updateScrollState = useCallback(() => {
    const viewport = getViewport();
    if (!viewport) return;

    setScrollState((prev) => {
      const nextScrollTop = viewport.scrollTop;
      const nextViewportHeight = viewport.clientHeight;
      if (
        prev.scrollTop === nextScrollTop &&
        prev.viewportHeight === nextViewportHeight
      ) {
        return prev;
      }

      return { scrollTop: nextScrollTop, viewportHeight: nextViewportHeight };
    });
  }, [getViewport]);

  useEffect(() => {
    const viewport = getViewport();
    if (!viewport) return;

    updateScrollState();

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateScrollState();
      });
    };

    const THROTTLE_MS = 150;
    let resizeLastRun = 0;
    let resizeTimeoutId: ReturnType<typeof setTimeout> | null = null;

    const handleResize = () => {
      const now = Date.now();
      const elapsed = now - resizeLastRun;
      if (elapsed >= THROTTLE_MS || resizeLastRun === 0) {
        resizeLastRun = now;
        updateScrollState();
        if (resizeTimeoutId !== null) {
          clearTimeout(resizeTimeoutId);
          resizeTimeoutId = null;
        }
      } else if (resizeTimeoutId === null) {
        resizeTimeoutId = setTimeout(() => {
          resizeTimeoutId = null;
          resizeLastRun = Date.now();
          updateScrollState();
        }, THROTTLE_MS - elapsed);
      }
    };

    viewport.addEventListener('scroll', handleScroll, { passive: true });

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(viewport);

    return () => {
      viewport.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (resizeTimeoutId !== null) clearTimeout(resizeTimeoutId);
    };
  }, [getViewport, updateScrollState]);

  const pixelBoundsByColumn = useMemo(() => {
    const result = new Map<
      string,
      Array<{ topPixels: number; bottomPixels: number }>
    >();
    for (const [columnId, events] of eventsByColumnId) {
      result.set(
        columnId,
        events.map((event) =>
          getEventPixelBounds(event, earliestEventHour, timeZone)
        )
      );
    }

    return result;
  }, [eventsByColumnId, earliestEventHour, timeZone]);

  return useMemo(() => {
    const { scrollTop, viewportHeight } = scrollState;
    if (viewportHeight === 0 || pixelBoundsByColumn.size === 0) {
      return EMPTY_STATE;
    }

    const safeHeaderOffset = Math.max(0, headerOffset);
    const effectiveScrollTop = Math.max(0, scrollTop);
    const effectiveBottom = Math.max(
      effectiveScrollTop,
      scrollTop + viewportHeight - safeHeaderOffset
    );

    const above = new Set<string>();
    const below = new Set<string>();

    for (const [columnId, positions] of pixelBoundsByColumn) {
      let hasAbove = false;
      let hasBelow = false;

      for (const { topPixels, bottomPixels } of positions) {
        if (!hasAbove && bottomPixels <= effectiveScrollTop) {
          hasAbove = true;
        }
        if (!hasBelow && topPixels >= effectiveBottom) {
          hasBelow = true;
        }
        if (hasAbove && hasBelow) break;
      }

      if (hasAbove) above.add(columnId);
      if (hasBelow) below.add(columnId);
    }

    return { columnsWithAbove: above, columnsWithBelow: below };
  }, [pixelBoundsByColumn, scrollState, headerOffset]);
}
