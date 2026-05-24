import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import type {
  ColumnOverflowPropsHook,
  ColumnOverflowState,
  HorizontalColumnOverflowPropsHook,
  HorizontalOverflowState
} from '@/@types/common/components/big-calendar/shared/overflow-indicators';
import { DEFAULT_PIXELS_PER_HOUR } from '@/utils/common/big-calendar';
import type { TimeGridMinuteBounds } from '@/utils/common/big-calendar-segments';
import {
  SCROLL_EDGE_EPSILON,
  getNormalizedScrollLeft
} from '@/utils/common/rtl-scroll';

const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';
const SCROLL_OBSERVER_MS = 100;

const EMPTY_COLUMN_OVERFLOW: ColumnOverflowState = {
  columnsWithAbove: new Set(),
  columnsWithBelow: new Set(),
  hasAnyAbove: false,
  hasAnyBelow: false
};

const EMPTY_HORIZONTAL_OVERFLOW: HorizontalOverflowState = {
  hasAnyLeft: false,
  hasAnyRight: false
};

function getScrollViewport(
  scrollAreaRef: RefObject<HTMLDivElement | null>
): HTMLElement | null {
  return (
    scrollAreaRef.current?.querySelector<HTMLElement>(VIEWPORT_SELECTOR) ?? null
  );
}

function throttle(callback: () => void, waitMs: number) {
  let lastRun = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const run = () => {
    const now = Date.now();
    const elapsed = now - lastRun;
    if (elapsed >= waitMs || lastRun === 0) {
      lastRun = now;
      callback();
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }

      return;
    }

    timeoutId ??= setTimeout(() => {
      timeoutId = null;
      lastRun = Date.now();
      callback();
    }, waitMs - elapsed);
  };

  return {
    run,
    cancel: () => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    }
  };
}

function useViewportScrollObserver(
  enabled: boolean,
  getViewport: () => HTMLElement | null,
  onChange: () => void
) {
  useEffect(() => {
    if (!enabled) return;

    const viewport = getViewport();
    if (!viewport) return;

    onChange();
    const throttled = throttle(onChange, SCROLL_OBSERVER_MS);

    viewport.addEventListener('scroll', throttled.run, { passive: true });
    const resizeObserver = new ResizeObserver(throttled.run);
    resizeObserver.observe(viewport);

    return () => {
      viewport.removeEventListener('scroll', throttled.run);
      resizeObserver.disconnect();
      throttled.cancel();
    };
  }, [enabled, getViewport, onChange]);
}

function getEventPixelBounds(
  event: TimeGridMinuteBounds,
  earliestEventHour: number,
  pixelsPerHour = DEFAULT_PIXELS_PER_HOUR
): { topPixels: number; bottomPixels: number } {
  const originMinutes = earliestEventHour * 60;
  const pixelsPerMinute = pixelsPerHour / 60;

  return {
    topPixels: (event.startMinutes - originMinutes) * pixelsPerMinute,
    bottomPixels: (event.endMinutes - originMinutes) * pixelsPerMinute
  };
}

function columnOverflowResult(
  hasAnyAbove: boolean,
  hasAnyBelow: boolean
): ColumnOverflowState {
  if (!hasAnyAbove && !hasAnyBelow) return EMPTY_COLUMN_OVERFLOW;

  return {
    columnsWithAbove: EMPTY_COLUMN_OVERFLOW.columnsWithAbove,
    columnsWithBelow: EMPTY_COLUMN_OVERFLOW.columnsWithBelow,
    hasAnyAbove,
    hasAnyBelow
  };
}

export function useColumnOverflow(
  props: ColumnOverflowPropsHook
): ColumnOverflowState {
  const [scrollState, setScrollState] = useState({
    scrollTop: 0,
    viewportHeight: 0
  });

  const getViewport = useCallback(
    () => getScrollViewport(props.scrollAreaRef),
    [props.scrollAreaRef]
  );

  const updateScrollState = useCallback(() => {
    const viewport = getViewport();
    if (!viewport) return;

    setScrollState((prev) => {
      const scrollTop = viewport.scrollTop;
      const viewportHeight = viewport.clientHeight;
      if (
        prev.scrollTop === scrollTop &&
        prev.viewportHeight === viewportHeight
      ) {
        return prev;
      }

      return { scrollTop, viewportHeight };
    });
  }, [getViewport]);

  useViewportScrollObserver(
    props.scrollState === undefined,
    getViewport,
    updateScrollState
  );

  return useMemo(() => {
    const { scrollTop, viewportHeight } = props.scrollState ?? scrollState;
    if (viewportHeight === 0 || props.eventsByColumnId.size === 0) {
      return EMPTY_COLUMN_OVERFLOW;
    }

    const headerOffset = Math.max(0, props.headerOffset ?? 0);
    const pixelsPerHour = props.pixelsPerHour ?? DEFAULT_PIXELS_PER_HOUR;
    const visibleBottom = scrollTop + viewportHeight - headerOffset;

    let hasAnyAbove = false;
    let hasAnyBelow = false;

    columnLoop: for (const events of props.eventsByColumnId.values()) {
      for (const event of events) {
        const { topPixels, bottomPixels } = getEventPixelBounds(
          event,
          props.earliestEventHour,
          pixelsPerHour
        );
        if (!hasAnyAbove && bottomPixels <= scrollTop) hasAnyAbove = true;
        if (!hasAnyBelow && topPixels >= visibleBottom) hasAnyBelow = true;
        if (hasAnyAbove && hasAnyBelow) break columnLoop;
      }
    }

    return columnOverflowResult(hasAnyAbove, hasAnyBelow);
  }, [
    props.eventsByColumnId,
    props.earliestEventHour,
    props.headerOffset,
    props.pixelsPerHour,
    props.scrollState,
    scrollState
  ]);
}

function hasEventsInPhysicalRange(
  physicalStart: number,
  physicalCount: number,
  doctorCount: number,
  isRtl: boolean,
  doctors: Array<{ id: string }>,
  eventsByColumnId: Map<string, CalendarEvent[]>
): boolean {
  for (let i = 0; i < physicalCount; i++) {
    const doctorIndex = isRtl
      ? doctorCount - 1 - (physicalStart + i)
      : physicalStart + i;
    const doctorId = doctors[doctorIndex]?.id;
    if (!doctorId) continue;
    const events = eventsByColumnId.get(doctorId);
    if (events && events.length > 0) return true;
  }

  return false;
}

export function useHorizontalColumnOverflow(
  props: HorizontalColumnOverflowPropsHook
): HorizontalOverflowState {
  const [scrollState, setScrollState] = useState({
    normalizedScrollLeft: 0,
    viewportWidth: 0
  });

  const getViewport = useCallback(
    () => getScrollViewport(props.scrollAreaRef),
    [props.scrollAreaRef]
  );

  const updateHorizontalScroll = useCallback(() => {
    const viewport = getViewport();
    if (!viewport) return;

    setScrollState((prev) => {
      const normalizedScrollLeft = getNormalizedScrollLeft(viewport);
      const viewportWidth = viewport.clientWidth;
      if (
        Math.abs(prev.normalizedScrollLeft - normalizedScrollLeft) < 1 &&
        prev.viewportWidth === viewportWidth
      ) {
        return prev;
      }

      return { normalizedScrollLeft, viewportWidth };
    });
  }, [getViewport]);

  useViewportScrollObserver(
    props.scrollState === undefined,
    getViewport,
    updateHorizontalScroll
  );

  return useMemo(() => {
    const normalizedScrollLeft =
      props.scrollState?.scrollLeft ?? scrollState.normalizedScrollLeft;
    const viewportWidth =
      props.scrollState?.viewportWidth ?? scrollState.viewportWidth;
    const viewport = getViewport();
    const maxScrollLeft = viewport
      ? Math.max(0, viewport.scrollWidth - viewport.clientWidth)
      : 0;

    if (
      viewportWidth === 0 ||
      maxScrollLeft <= 0 ||
      props.doctors.length === 0 ||
      props.columnWidth <= 0
    ) {
      return EMPTY_HORIZONTAL_OVERFLOW;
    }

    const hasScrollLeft = normalizedScrollLeft > SCROLL_EDGE_EPSILON;
    const hasScrollRight =
      normalizedScrollLeft < maxScrollLeft - SCROLL_EDGE_EPSILON;

    if (!hasScrollLeft && !hasScrollRight) {
      return EMPTY_HORIZONTAL_OVERFLOW;
    }

    const visibleWidth = Math.max(
      0,
      viewportWidth - props.stickyColumnWidth
    );
    const physicalColumnsOffLeft = Math.max(
      0,
      Math.floor(normalizedScrollLeft / props.columnWidth)
    );
    const firstOffRightIndex = Math.ceil(
      (normalizedScrollLeft + visibleWidth) / props.columnWidth
    );
    const physicalColumnsOffRight = Math.max(
      0,
      props.doctors.length - firstOffRightIndex
    );
    const doctorCount = props.doctors.length;

    return {
      hasAnyLeft:
        hasScrollLeft &&
        physicalColumnsOffLeft > 0 &&
        hasEventsInPhysicalRange(
          0,
          physicalColumnsOffLeft,
          doctorCount,
          props.isRtl,
          props.doctors,
          props.eventsByColumnId
        ),
      hasAnyRight:
        hasScrollRight &&
        physicalColumnsOffRight > 0 &&
        hasEventsInPhysicalRange(
          doctorCount - physicalColumnsOffRight,
          physicalColumnsOffRight,
          doctorCount,
          props.isRtl,
          props.doctors,
          props.eventsByColumnId
        )
    };
  }, [
    getViewport,
    scrollState,
    props.scrollState,
    props.doctors,
    props.eventsByColumnId,
    props.columnWidth,
    props.stickyColumnWidth,
    props.isRtl
  ]);
}
