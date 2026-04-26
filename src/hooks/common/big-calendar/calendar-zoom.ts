import { useCallback, useLayoutEffect, useRef } from 'react';
import type { CalendarView } from '@/@types/common/big-calendar';
import {
  buildAppearancePreferencesUpdate,
  scheduleUserPreferencesUpdate
} from '@/lib/convex/data/user-preferences';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { getPixelsPerHour } from '@/utils/common/big-calendar';
import { getAdjacentCalendarZoom } from '@/utils/common/calendar-zoom';

interface CalendarZoomPropsHook {
  view: CalendarView;
  isDraggingEvent: boolean;
  pixelsPerHour: number;
  rootRef: React.RefObject<HTMLDivElement | null>;
}

export function useCalendarZoom(props: CalendarZoomPropsHook) {
  const setAppearance = useUserPreferencesStore((state) => state.setAppearance);
  const zoomAnchorRef = useRef<{
    centerHours: number;
    viewport: HTMLElement;
  } | null>(null);

  const handleCalendarZoomWheel = useCallback(
    (event: React.WheelEvent<HTMLDivElement>) => {
      if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (props.isDraggingEvent) return;
      if (props.view !== 'range' && props.view !== 'doctor') return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const viewport = target.closest(
        '[data-slot="scroll-area-viewport"]'
      ) as HTMLElement | null;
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

      const oldPixelsPerHour = getPixelsPerHour(currentZoom);
      const centerPixels = viewport.scrollTop + viewport.clientHeight / 2;
      const centerHours = centerPixels / oldPixelsPerHour;
      zoomAnchorRef.current = { centerHours, viewport };

      setAppearance({ calendarZoom: nextZoom });
      scheduleUserPreferencesUpdate(
        buildAppearancePreferencesUpdate(
          useUserPreferencesStore.getState().appearance
        )
      );
      event.preventDefault();
    },
    [props.isDraggingEvent, props.view, props.rootRef, setAppearance]
  );

  useLayoutEffect(() => {
    const anchor = zoomAnchorRef.current;
    if (!anchor) return;
    zoomAnchorRef.current = null;

    const newScrollTop =
      anchor.centerHours * props.pixelsPerHour -
      anchor.viewport.clientHeight / 2;
    anchor.viewport.scrollTop = Math.max(0, newScrollTop);
  }, [props.pixelsPerHour]);

  return handleCalendarZoomWheel;
}
