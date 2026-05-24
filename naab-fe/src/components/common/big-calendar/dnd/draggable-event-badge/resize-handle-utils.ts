export const CALENDAR_EVENT_RESIZE_HANDLE_ATTR = 'data-calendar-event-resize-handle';

const resizeHandleSelector = `[${CALENDAR_EVENT_RESIZE_HANDLE_ATTR}]`;

export const isCalendarEventResizeHandleTarget = (
  target: EventTarget | null
): boolean =>
  target instanceof Element && !!target.closest(resizeHandleSelector);
