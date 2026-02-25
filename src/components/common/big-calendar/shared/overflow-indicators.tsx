import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { DEFAULT_PIXELS_PER_HOUR } from '@/utils/common/big-calendar';
import type { TimeGridMinuteBounds } from '@/utils/common/big-calendar-segments';

const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';
const SCROLL_EDGE_EPSILON = 2;

function getScrollViewport(
  scrollAreaRef: RefObject<HTMLDivElement | null>
): HTMLElement | null {
  const scrollArea = scrollAreaRef.current;
  if (!scrollArea) return null;

  return scrollArea.querySelector(VIEWPORT_SELECTOR) as HTMLElement | null;
}

function getEventPixelBounds(
  event: TimeGridMinuteBounds,
  earliestEventHour: number,
  pixelsPerHour = DEFAULT_PIXELS_PER_HOUR
): { topPixels: number; bottomPixels: number } {
  const firstHourMinutes = earliestEventHour * 60;

  const topPixels =
    ((event.startMinutes - firstHourMinutes) / 60) * pixelsPerHour;
  const bottomPixels =
    ((event.endMinutes - firstHourMinutes) / 60) * pixelsPerHour;

  return { topPixels, bottomPixels };
}

interface UseColumnOverflowOptions {
  scrollAreaRef: RefObject<HTMLDivElement | null>;
  eventsByColumnId: Map<string, TimeGridMinuteBounds[]>;
  earliestEventHour: number;
  headerOffset?: number;
  pixelsPerHour?: number;
}

interface ColumnOverflowState {
  columnsWithAbove: Set<string>;
  columnsWithBelow: Set<string>;
  hasAnyAbove: boolean;
  hasAnyBelow: boolean;
}

const EMPTY_STATE: ColumnOverflowState = {
  columnsWithAbove: new Set<string>(),
  columnsWithBelow: new Set<string>(),
  hasAnyAbove: false,
  hasAnyBelow: false
};

export function useColumnOverflow(
  options: UseColumnOverflowOptions
): ColumnOverflowState {
  const {
    scrollAreaRef,
    eventsByColumnId,
    earliestEventHour,
    headerOffset = 0,
    pixelsPerHour = DEFAULT_PIXELS_PER_HOUR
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

    const SCROLL_THROTTLE_MS = 100;
    let scrollLastRun = 0;
    let scrollTimeoutId: ReturnType<typeof setTimeout> | null = null;

    const handleScroll = () => {
      const now = Date.now();
      const elapsed = now - scrollLastRun;
      if (elapsed >= SCROLL_THROTTLE_MS || scrollLastRun === 0) {
        scrollLastRun = now;
        updateScrollState();
        if (scrollTimeoutId !== null) {
          clearTimeout(scrollTimeoutId);
          scrollTimeoutId = null;
        }
      } else if (scrollTimeoutId === null) {
        scrollTimeoutId = setTimeout(() => {
          scrollTimeoutId = null;
          scrollLastRun = Date.now();
          updateScrollState();
        }, SCROLL_THROTTLE_MS - elapsed);
      }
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
      if (scrollTimeoutId !== null) clearTimeout(scrollTimeoutId);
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
          getEventPixelBounds(event, earliestEventHour, pixelsPerHour)
        )
      );
    }

    return result;
  }, [eventsByColumnId, earliestEventHour, pixelsPerHour]);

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

    return {
      columnsWithAbove: above,
      columnsWithBelow: below,
      hasAnyAbove: above.size > 0,
      hasAnyBelow: below.size > 0
    };
  }, [pixelBoundsByColumn, scrollState, headerOffset]);
}

type RtlScrollBehavior = 'negative' | 'reverse' | 'default';

let rtlScrollBehaviorCache: RtlScrollBehavior | null = null;

function detectRtlScrollBehavior(): RtlScrollBehavior {
  if (rtlScrollBehaviorCache) return rtlScrollBehaviorCache;
  if (typeof document === 'undefined') return 'reverse';

  const el = document.createElement('div');
  el.style.width = '4px';
  el.style.height = '1px';
  el.style.position = 'absolute';
  el.style.top = '-9999px';
  el.style.overflow = 'scroll';
  el.style.direction = 'rtl';

  const child = document.createElement('div');
  child.style.width = '8px';
  child.style.height = '1px';
  el.appendChild(child);
  document.body.appendChild(el);

  if (el.scrollLeft > 0) {
    rtlScrollBehaviorCache = 'default';
  } else {
    el.scrollLeft = 1;
    rtlScrollBehaviorCache = el.scrollLeft === 0 ? 'negative' : 'reverse';
  }

  document.body.removeChild(el);

  return rtlScrollBehaviorCache;
}

function getNormalizedScrollLeft(viewport: HTMLElement): number {
  const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
  if (maxScroll <= SCROLL_EDGE_EPSILON) return 0;

  const direction = getComputedStyle(viewport).direction;
  if (direction !== 'rtl') return viewport.scrollLeft;

  const behavior = detectRtlScrollBehavior();
  switch (behavior) {
    case 'negative':
      return viewport.scrollLeft + maxScroll;
    case 'reverse':
      return maxScroll - viewport.scrollLeft;
    default:
      return viewport.scrollLeft;
  }
}

function hasEventsInPhysicalRange(
  physicalStart: number,
  physicalCount: number,
  doctorCount: number,
  isRtl: boolean,
  doctors: Array<{ id: string }>,
  eventsByColumnId: Map<string, CalendarEvent[]>
): boolean {
  for (let j = physicalStart; j < physicalStart + physicalCount; j++) {
    const doctorIndex = isRtl ? doctorCount - 1 - j : j;
    const doctor = doctors[doctorIndex];
    if (!doctor) continue;
    const events = eventsByColumnId.get(doctor.id);
    if (events && events.length > 0) return true;
  }

  return false;
}

interface UseHorizontalColumnOverflowOptions {
  scrollAreaRef: RefObject<HTMLDivElement | null>;
  doctors: Array<{ id: string }>;
  eventsByColumnId: Map<string, CalendarEvent[]>;
  columnWidth: number;
  stickyColumnWidth: number;
  isRtl: boolean;
}

interface HorizontalOverflowState {
  hasAnyLeft: boolean;
  hasAnyRight: boolean;
}

const EMPTY_HORIZONTAL_STATE: HorizontalOverflowState = {
  hasAnyLeft: false,
  hasAnyRight: false
};

export function useHorizontalColumnOverflow(
  options: UseHorizontalColumnOverflowOptions
): HorizontalOverflowState {
  const {
    scrollAreaRef,
    doctors,
    eventsByColumnId,
    columnWidth,
    stickyColumnWidth,
    isRtl
  } = options;

  const [scrollState, setScrollState] = useState({
    normalizedScrollLeft: 0,
    viewportWidth: 0,
    maxScrollLeft: 0
  });

  const getViewport = useCallback(
    () => getScrollViewport(scrollAreaRef),
    [scrollAreaRef]
  );

  const updateHorizontalScroll = useCallback(() => {
    const viewport = getViewport();
    if (!viewport) return;

    setScrollState((prev) => {
      const normalized = getNormalizedScrollLeft(viewport);
      const width = viewport.clientWidth;
      const max = Math.max(0, viewport.scrollWidth - viewport.clientWidth);

      if (
        Math.abs(prev.normalizedScrollLeft - normalized) < 1 &&
        prev.viewportWidth === width &&
        prev.maxScrollLeft === max
      ) {
        return prev;
      }

      return {
        normalizedScrollLeft: normalized,
        viewportWidth: width,
        maxScrollLeft: max
      };
    });
  }, [getViewport]);

  useEffect(() => {
    const viewport = getViewport();
    if (!viewport) return;

    updateHorizontalScroll();

    const SCROLL_THROTTLE_MS = 100;
    let scrollLastRun = 0;
    let scrollTimeoutId: ReturnType<typeof setTimeout> | null = null;

    const handleScroll = () => {
      const now = Date.now();
      const elapsed = now - scrollLastRun;
      if (elapsed >= SCROLL_THROTTLE_MS || scrollLastRun === 0) {
        scrollLastRun = now;
        updateHorizontalScroll();
        if (scrollTimeoutId !== null) {
          clearTimeout(scrollTimeoutId);
          scrollTimeoutId = null;
        }
      } else if (scrollTimeoutId === null) {
        scrollTimeoutId = setTimeout(() => {
          scrollTimeoutId = null;
          scrollLastRun = Date.now();
          updateHorizontalScroll();
        }, SCROLL_THROTTLE_MS - elapsed);
      }
    };

    const THROTTLE_MS = 150;
    let resizeLastRun = 0;
    let resizeTimeoutId: ReturnType<typeof setTimeout> | null = null;

    const handleResize = () => {
      const now = Date.now();
      const elapsed = now - resizeLastRun;
      if (elapsed >= THROTTLE_MS || resizeLastRun === 0) {
        resizeLastRun = now;
        updateHorizontalScroll();
        if (resizeTimeoutId !== null) {
          clearTimeout(resizeTimeoutId);
          resizeTimeoutId = null;
        }
      } else if (resizeTimeoutId === null) {
        resizeTimeoutId = setTimeout(() => {
          resizeTimeoutId = null;
          resizeLastRun = Date.now();
          updateHorizontalScroll();
        }, THROTTLE_MS - elapsed);
      }
    };

    viewport.addEventListener('scroll', handleScroll, { passive: true });
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(viewport);

    return () => {
      viewport.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      if (scrollTimeoutId !== null) clearTimeout(scrollTimeoutId);
      if (resizeTimeoutId !== null) clearTimeout(resizeTimeoutId);
    };
  }, [getViewport, updateHorizontalScroll]);

  return useMemo(() => {
    const { normalizedScrollLeft, viewportWidth, maxScrollLeft } = scrollState;
    if (
      viewportWidth === 0 ||
      maxScrollLeft <= 0 ||
      doctors.length === 0 ||
      columnWidth <= 0
    ) {
      return EMPTY_HORIZONTAL_STATE;
    }

    const hasScrollLeft = normalizedScrollLeft > SCROLL_EDGE_EPSILON;
    const hasScrollRight =
      normalizedScrollLeft < maxScrollLeft - SCROLL_EDGE_EPSILON;

    if (!hasScrollLeft && !hasScrollRight) {
      return EMPTY_HORIZONTAL_STATE;
    }

    const visibleWidth = Math.max(0, viewportWidth - stickyColumnWidth);
    const physicalColumnsOffLeft = Math.max(
      0,
      Math.floor(normalizedScrollLeft / columnWidth)
    );
    const firstOffRightIndex = Math.ceil(
      (normalizedScrollLeft + visibleWidth) / columnWidth
    );
    const physicalColumnsOffRight = Math.max(
      0,
      doctors.length - firstOffRightIndex
    );

    const doctorCount = doctors.length;
    const hasEventsLeft =
      hasScrollLeft &&
      physicalColumnsOffLeft > 0 &&
      hasEventsInPhysicalRange(
        0,
        physicalColumnsOffLeft,
        doctorCount,
        isRtl,
        doctors,
        eventsByColumnId
      );
    const hasEventsRight =
      hasScrollRight &&
      physicalColumnsOffRight > 0 &&
      hasEventsInPhysicalRange(
        doctorCount - physicalColumnsOffRight,
        physicalColumnsOffRight,
        doctorCount,
        isRtl,
        doctors,
        eventsByColumnId
      );

    return {
      hasAnyLeft: hasEventsLeft,
      hasAnyRight: hasEventsRight
    };
  }, [
    scrollState,
    doctors,
    eventsByColumnId,
    columnWidth,
    stickyColumnWidth,
    isRtl
  ]);
}
