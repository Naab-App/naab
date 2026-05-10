import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import type { CalendarView } from '@/@types/common/big-calendar';
import {
  buildAppearancePreferencesUpdate,
  scheduleUserPreferencesUpdate
} from '@/lib/convex/user-preferences-sync';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { getPixelsPerHour } from '@/utils/common/big-calendar';
import { getAdjacentCalendarZoom } from '@/utils/common/calendar-zoom';

const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';
const ZOOM_CONTENT_SELECTOR = '[data-calendar-zoom-content]';
const ZOOM_CORRECTION_DURATION_MS = 260;

interface CalendarZoomPropsHook {
  view: CalendarView;
  isDraggingEvent: boolean;
  pixelsPerHour: number;
  rootRef: React.RefObject<HTMLDivElement | null>;
}

interface ZoomContentMetrics {
  offsetPixels: number;
  heightPixels: number;
}

interface CalendarZoomAnchor {
  anchorOffsetPixels: number;
  correctionEndsAt: number;
  frameId: number | null;
  hoursFromContentTop: number;
  viewport: HTMLElement;
}

type CalendarZoomWheelEvent = React.WheelEvent<HTMLDivElement> | WheelEvent;

function getZoomContentMetrics(viewport: HTMLElement): ZoomContentMetrics {
  const zoomContent = viewport.querySelector<HTMLElement>(
    ZOOM_CONTENT_SELECTOR
  );
  if (!zoomContent) {
    return {
      offsetPixels: 0,
      heightPixels: Math.max(1, viewport.scrollHeight)
    };
  }

  const viewportRect = viewport.getBoundingClientRect();
  const zoomContentRect = zoomContent.getBoundingClientRect();

  return {
    offsetPixels: zoomContentRect.top - viewportRect.top + viewport.scrollTop,
    heightPixels: Math.max(1, zoomContentRect.height)
  };
}

function getZoomAnchorOffsetPixels(
  viewport: HTMLElement,
  metrics: ZoomContentMetrics,
  preferredOffsetPixels: number
): number {
  const contentStartPixels = Math.min(
    viewport.clientHeight,
    Math.max(0, metrics.offsetPixels)
  );
  const contentEndPixels = Math.min(
    viewport.clientHeight,
    Math.max(
      contentStartPixels,
      metrics.offsetPixels + metrics.heightPixels - viewport.scrollTop
    )
  );

  return Math.min(
    contentEndPixels,
    Math.max(contentStartPixels, preferredOffsetPixels)
  );
}

function getZoomPointerOffsetPixels(
  event: CalendarZoomWheelEvent,
  viewport: HTMLElement,
  metrics: ZoomContentMetrics
): number {
  const viewportRect = viewport.getBoundingClientRect();
  const pointerOffsetPixels = event.clientY - viewportRect.top;
  const fallbackOffsetPixels =
    Math.min(viewport.clientHeight, Math.max(0, metrics.offsetPixels)) +
    (viewport.clientHeight -
      Math.min(viewport.clientHeight, Math.max(0, metrics.offsetPixels))) /
      2;

  return getZoomAnchorOffsetPixels(
    viewport,
    metrics,
    Number.isFinite(pointerOffsetPixels)
      ? pointerOffsetPixels
      : fallbackOffsetPixels
  );
}

export function useCalendarZoom(props: CalendarZoomPropsHook) {
  const setAppearance = useUserPreferencesStore((state) => state.setAppearance);
  const [isZooming, setIsZooming] = useState(false);
  const zoomAnchorRef = useRef<CalendarZoomAnchor | null>(null);

  const correctZoomAnchor = useCallback(() => {
    const anchor = zoomAnchorRef.current;
    if (!anchor) return;

    const zoomContentMetrics = getZoomContentMetrics(anchor.viewport);
    const anchorOffsetPixels = getZoomAnchorOffsetPixels(
      anchor.viewport,
      zoomContentMetrics,
      anchor.anchorOffsetPixels
    );
    const newScrollTop =
      zoomContentMetrics.offsetPixels +
      anchor.hoursFromContentTop * props.pixelsPerHour -
      anchorOffsetPixels;
    const maxScrollTop = Math.max(
      0,
      anchor.viewport.scrollHeight - anchor.viewport.clientHeight
    );
    anchor.viewport.scrollTop = Math.min(
      maxScrollTop,
      Math.max(0, newScrollTop)
    );
  }, [props.pixelsPerHour]);

  const handleCalendarZoomWheelEvent = useCallback(
    (event: CalendarZoomWheelEvent) => {
      if (event.defaultPrevented) return;
      if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (props.isDraggingEvent) return;
      if (props.view !== 'range' && props.view !== 'doctor') return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const viewport = target.closest(VIEWPORT_SELECTOR) as HTMLElement | null;
      const rootElement = props.rootRef.current;
      if (!viewport || !rootElement || !rootElement.contains(viewport)) {
        return;
      }

      const delta = event.deltaY !== 0 ? event.deltaY : event.deltaX;
      if (delta === 0) return;

      const currentZoom =
        useUserPreferencesStore.getState().appearance.calendarZoom;
      const nextZoom = getAdjacentCalendarZoom(
        currentZoom,
        delta < 0 ? 'in' : 'out'
      );
      if (nextZoom === currentZoom) {
        event.preventDefault();

        return;
      }

      const previousAnchor = zoomAnchorRef.current;
      if (previousAnchor && previousAnchor.frameId !== null) {
        cancelAnimationFrame(previousAnchor.frameId);
      }

      const zoomContentMetrics = getZoomContentMetrics(viewport);
      const anchorOffsetPixels = getZoomPointerOffsetPixels(
        event,
        viewport,
        zoomContentMetrics
      );
      const anchorGridPixels =
        viewport.scrollTop +
        anchorOffsetPixels -
        zoomContentMetrics.offsetPixels;
      const oldPixelsPerHour = getPixelsPerHour(currentZoom);
      zoomAnchorRef.current = {
        anchorOffsetPixels,
        correctionEndsAt: 0,
        frameId: null,
        hoursFromContentTop: anchorGridPixels / oldPixelsPerHour,
        viewport
      };

      event.preventDefault();
      setIsZooming(true);
      setAppearance({ calendarZoom: nextZoom });
      scheduleUserPreferencesUpdate(
        buildAppearancePreferencesUpdate(
          useUserPreferencesStore.getState().appearance
        )
      );
    },
    [props.isDraggingEvent, props.view, props.rootRef, setAppearance]
  );

  useLayoutEffect(() => {
    const anchor = zoomAnchorRef.current;
    if (!anchor) return;

    if (anchor.frameId !== null) {
      cancelAnimationFrame(anchor.frameId);
    }

    anchor.correctionEndsAt = performance.now() + ZOOM_CORRECTION_DURATION_MS;

    const runCorrectionFrame = () => {
      const currentAnchor = zoomAnchorRef.current;
      if (!currentAnchor) return;

      correctZoomAnchor();

      if (performance.now() < currentAnchor.correctionEndsAt) {
        currentAnchor.frameId = requestAnimationFrame(runCorrectionFrame);

        return;
      }

      currentAnchor.frameId = null;
      zoomAnchorRef.current = null;
      setIsZooming(false);
    };

    runCorrectionFrame();
  }, [correctZoomAnchor, props.pixelsPerHour]);

  useEffect(() => {
    const rootElement = props.rootRef.current;
    if (!rootElement) return;

    const handleNativeWheel = (event: WheelEvent) => {
      handleCalendarZoomWheelEvent(event);
    };

    rootElement.addEventListener('wheel', handleNativeWheel, {
      capture: true,
      passive: false
    });

    return () => {
      rootElement.removeEventListener('wheel', handleNativeWheel, true);
    };
  }, [handleCalendarZoomWheelEvent, props.rootRef]);

  useEffect(() => {
    return () => {
      const anchor = zoomAnchorRef.current;
      if (anchor && anchor.frameId !== null) {
        cancelAnimationFrame(anchor.frameId);
      }
    };
  }, []);

  return {
    handleCalendarZoomWheel: handleCalendarZoomWheelEvent,
    isZooming
  };
}
