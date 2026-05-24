import { useCallback, useEffect, useRef } from 'react';
import type { TouchEvent as ReactTouchEvent } from 'react';
import { CALENDAR_CANCEL_SLOT_DRAG_EVENT } from '@/constants/common/calendar-long-press-pan';
import type { PendingVisitCreateSelection } from '@/stores/pending-visit-create';
import { MINUTES_PER_SNAP } from '@/utils/common/big-calendar';
import { hapticDragPick, hapticTap } from '@/utils/common/haptics';
import {
  getDateKeyInTimeZone,
  getTimePartsInTimeZone
} from '@/utils/common/time-zone';

const TOUCH_LONG_PRESS_MS = 200;
const TOUCH_SCROLL_THRESHOLD_PX = 8;
const HAPTIC_SNAP_THROTTLE_MS = 80;

interface DragToCreatePropsHook {
  canCreate: boolean;
  firstHour: number;
  pixelsPerHour: number;
  onRangeSelect: (startMinute: number, endMinute: number) => void;
  onClick: (hour: number, minute: number) => void;
}

interface PersistedDragToCreatePreviewStyleParams {
  selection: PendingVisitCreateSelection | null;
  dayKey: string;
  firstHour: number;
  pixelsPerHour: number;
  timeZone?: string;
  doctorId?: string;
}

interface DragToCreatePreviewStyle {
  top: string;
  height: string;
}

interface TouchGestureState {
  touchId: number;
  startX: number;
  startY: number;
  pending: boolean;
  isScrolling: boolean;
  activationTimer: ReturnType<typeof setTimeout> | null;
  lastHapticAt: number;
}

function getTouchById(
  touches: { readonly length: number },
  touchId: number
): Touch | null {
  const list = touches as { readonly [index: number]: Touch | undefined };

  for (let index = 0; index < touches.length; index += 1) {
    const touch = list[index];
    if (touch && touch.identifier === touchId) {
      return touch;
    }
  }

  return null;
}

function isCalendarPanSkipTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }

  return target.closest('[data-calendar-pan-skip]') !== null;
}

function getDragToCreatePreviewStyle(
  startMinute: number,
  currentMinute: number,
  firstHour: number,
  pixelsPerHour: number
): DragToCreatePreviewStyle | null {
  const from = Math.min(startMinute, currentMinute);
  const to = Math.max(startMinute, currentMinute);
  if (to - from < MINUTES_PER_SNAP) return null;
  const pxPerMin = pixelsPerHour / 60;

  return {
    top: `${(from - firstHour * 60) * pxPerMin}px`,
    height: `${(to - from) * pxPerMin}px`
  };
}

export function getPersistedDragToCreatePreviewStyle(
  params: PersistedDragToCreatePreviewStyleParams
) {
  const { selection, dayKey, firstHour, pixelsPerHour, timeZone, doctorId } =
    params;
  if (!selection) return null;
  if (doctorId && selection.dentistId && selection.dentistId !== doctorId) {
    return null;
  }

  const startDate = new Date(selection.startDate);
  if (getDateKeyInTimeZone(startDate, timeZone) !== dayKey) return null;

  const startTimeParts = getTimePartsInTimeZone(startDate, timeZone);
  const endTimeParts = getTimePartsInTimeZone(
    new Date(selection.endDate),
    timeZone
  );
  const from = startTimeParts.hour * 60 + startTimeParts.minute;
  const to = endTimeParts.hour * 60 + endTimeParts.minute;

  return to - from < MINUTES_PER_SNAP
    ? null
    : getDragToCreatePreviewStyle(from, to, firstHour, pixelsPerHour);
}

export function useDragToCreate(props: DragToCreatePropsHook) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({
    active: false,
    startMinute: 0,
    currentMinute: 0,
    didDrag: false,
    suppressClick: false,
    previewKey: null as string | null
  });
  const touchRef = useRef<TouchGestureState | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const removeListenersRef = useRef<(() => void) | null>(null);
  const removeTouchListenersRef = useRef<(() => void) | null>(null);

  const hidePreview = useCallback(() => {
    const el = previewRef.current;
    if (el) el.style.display = 'none';
    dragRef.current.previewKey = null;
  }, []);

  const setDragActive = useCallback((active: boolean) => {
    const container = containerRef.current;
    if (!container) return;
    if (active) {
      container.setAttribute('data-drag-to-create-active', 'true');
    } else {
      container.removeAttribute('data-drag-to-create-active');
    }
  }, []);

  const clearTouchGesture = useCallback(() => {
    const touch = touchRef.current;
    if (touch?.activationTimer) {
      clearTimeout(touch.activationTimer);
    }
    touchRef.current = null;
    removeTouchListenersRef.current?.();
    removeTouchListenersRef.current = null;
  }, []);

  const deactivateDrag = useCallback(() => {
    const d = dragRef.current;
    d.active = false;
    d.didDrag = false;
    removeListenersRef.current?.();
    removeListenersRef.current = null;
    clearTouchGesture();
    setDragActive(false);
  }, [clearTouchGesture, setDragActive]);

  const clearDrag = useCallback(() => {
    deactivateDrag();
    hidePreview();
  }, [deactivateDrag, hidePreview]);

  const finishRangeSelectDrag = useCallback(() => {
    deactivateDrag();
    queueMicrotask(hidePreview);
  }, [deactivateDrag, hidePreview]);

  const cancelDrag = useCallback(() => {
    if (!dragRef.current.active) {
      clearTouchGesture();

      return;
    }
    dragRef.current.suppressClick = true;
    clearDrag();
  }, [clearDrag, clearTouchGesture]);

  const getMinuteFromY = useCallback((clientY: number) => {
    const container = containerRef.current;
    if (!container) return 0;
    const { firstHour, pixelsPerHour } = propsRef.current;
    const y = clientY - container.getBoundingClientRect().top;
    const raw = firstHour * 60 + (y / pixelsPerHour) * 60;
    const snapped = Math.round(raw / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;

    return Math.max(0, Math.min(24 * 60, snapped));
  }, []);

  const maybeHapticOnSnapChange = useCallback((minute: number) => {
    const touch = touchRef.current;
    if (!touch || dragRef.current.currentMinute === minute) {
      return;
    }

    const now = Date.now();
    if (now - touch.lastHapticAt < HAPTIC_SNAP_THROTTLE_MS) {
      return;
    }

    touch.lastHapticAt = now;
    hapticTap('selection');
  }, []);

  const updatePreview = useCallback(
    (currentMinute: number) => {
      const el = previewRef.current;
      if (!el) return;
      const { firstHour, pixelsPerHour } = propsRef.current;
      const style = getDragToCreatePreviewStyle(
        dragRef.current.startMinute,
        currentMinute,
        firstHour,
        pixelsPerHour
      );
      if (!style) {
        hidePreview();

        return;
      }
      const key = `${style.top}:${style.height}`;
      if (dragRef.current.previewKey !== key) {
        el.style.top = style.top;
        el.style.height = style.height;
        dragRef.current.previewKey = key;
      }
      el.style.display = 'block';
      setDragActive(true);
    },
    [hidePreview, setDragActive]
  );

  const handleDragMove = useCallback(
    (minute: number, withHaptic: boolean) => {
      const d = dragRef.current;
      if (!d.active) return;
      if (minute !== d.startMinute) {
        d.didDrag = true;
      }
      if (minute === d.currentMinute) {
        return;
      }
      if (withHaptic) {
        maybeHapticOnSnapChange(minute);
      }
      d.currentMinute = minute;
      updatePreview(minute);
    },
    [maybeHapticOnSnapChange, updatePreview]
  );

  const completeDragAt = useCallback(
    (endMinute: number) => {
      const d = dragRef.current;
      if (d.didDrag) {
        d.suppressClick = true;
        const from = Math.min(d.startMinute, endMinute);
        const to = Math.max(d.startMinute, endMinute);
        if (to - from >= MINUTES_PER_SNAP) {
          propsRef.current.onRangeSelect(from, to);
          finishRangeSelectDrag();

          return;
        }
      }
      clearDrag();
    },
    [clearDrag, finishRangeSelectDrag]
  );

  const markTouchScrolling = useCallback((touchState: TouchGestureState) => {
    touchState.isScrolling = true;
    if (touchState.activationTimer) {
      clearTimeout(touchState.activationTimer);
      touchState.activationTimer = null;
    }
  }, []);

  const activateTouchDrag = useCallback(
    (clientY: number) => {
      const touch = touchRef.current;
      if (!touch || !touch.pending || touch.isScrolling) {
        return;
      }

      touch.pending = false;
      const minute = getMinuteFromY(clientY);
      const d = dragRef.current;
      d.active = true;
      d.startMinute = minute;
      d.currentMinute = minute;
      d.didDrag = false;
      hapticDragPick();
      updatePreview(minute);
    },
    [getMinuteFromY, updatePreview]
  );

  const attachTouchWindowListeners = useCallback(() => {
    removeTouchListenersRef.current?.();

    const onTouchMove = (event: TouchEvent) => {
      const touchState = touchRef.current;
      if (!touchState) return;

      const touch = getTouchById(event.touches, touchState.touchId);
      if (!touch) return;

      if (touchState.pending && !dragRef.current.active) {
        const deltaX = touch.clientX - touchState.startX;
        const deltaY = touch.clientY - touchState.startY;
        if (Math.hypot(deltaX, deltaY) > TOUCH_SCROLL_THRESHOLD_PX) {
          markTouchScrolling(touchState);
        }

        return;
      }

      if (!dragRef.current.active) {
        return;
      }

      event.preventDefault();
      handleDragMove(getMinuteFromY(touch.clientY), true);
    };

    const finishTouch = (event: TouchEvent) => {
      const touchState = touchRef.current;
      if (!touchState) return;

      const touch = getTouchById(event.changedTouches, touchState.touchId);
      if (!touch) return;

      if (touchState.pending && !dragRef.current.active) {
        clearTouchGesture();

        return;
      }

      if (!dragRef.current.active) {
        clearTouchGesture();

        return;
      }

      completeDragAt(getMinuteFromY(touch.clientY));
    };

    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', finishTouch);
    window.addEventListener('touchcancel', finishTouch);
    removeTouchListenersRef.current = () => {
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', finishTouch);
      window.removeEventListener('touchcancel', finishTouch);
    };
  }, [
    clearTouchGesture,
    completeDragAt,
    getMinuteFromY,
    handleDragMove,
    markTouchScrolling
  ]);

  const attachWindowListeners = useCallback(() => {
    removeListenersRef.current?.();

    const onMove = (event: MouseEvent) => {
      handleDragMove(getMinuteFromY(event.clientY), false);
    };

    const onUp = (event: MouseEvent) => {
      if (!dragRef.current.active) return;
      completeDragAt(getMinuteFromY(event.clientY));
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !dragRef.current.active) return;
      event.preventDefault();
      event.stopPropagation();
      cancelDrag();
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    document.addEventListener('keydown', onKeyDown, true);
    removeListenersRef.current = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [cancelDrag, completeDragAt, getMinuteFromY, handleDragMove]);

  useEffect(() => {
    const onCancel = () => {
      if (dragRef.current.active || touchRef.current) {
        cancelDrag();
      }
    };
    window.addEventListener(CALENDAR_CANCEL_SLOT_DRAG_EVENT, onCancel);

    return () =>
      window.removeEventListener(CALENDAR_CANCEL_SLOT_DRAG_EVENT, onCancel);
  }, [cancelDrag]);

  useEffect(() => clearDrag, [clearDrag]);

  const handleMouseDown = useCallback(
    (event: React.MouseEvent) => {
      const { canCreate } = propsRef.current;
      if (!canCreate || event.button !== 0) return;
      const minute = getMinuteFromY(event.clientY);
      const d = dragRef.current;
      d.active = true;
      d.startMinute = minute;
      d.currentMinute = minute;
      d.didDrag = false;
      attachWindowListeners();
    },
    [attachWindowListeners, getMinuteFromY]
  );

  const handleTouchStart = useCallback(
    (event: ReactTouchEvent) => {
      const { canCreate } = propsRef.current;
      if (!canCreate) return;
      if (event.touches.length !== 1) return;
      if (isCalendarPanSkipTarget(event.target)) return;

      const touch = event.touches[0];
      if (!touch) return;

      clearTouchGesture();

      touchRef.current = {
        touchId: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        pending: true,
        isScrolling: false,
        activationTimer: null,
        lastHapticAt: 0
      };

      attachTouchWindowListeners();

      const touchState = touchRef.current;
      if (!touchState) return;

      touchState.activationTimer = setTimeout(() => {
        const currentTouch = touchRef.current;
        if (!currentTouch || currentTouch.touchId !== touch.identifier) {
          return;
        }

        activateTouchDrag(currentTouch.startY);
      }, TOUCH_LONG_PRESS_MS);
    },
    [activateTouchDrag, attachTouchWindowListeners, clearTouchGesture]
  );

  const handleTouchCancel = useCallback(() => {
    cancelDrag();
  }, [cancelDrag]);

  const handleSlotClick = useCallback((hour: number, minute: number) => {
    const d = dragRef.current;
    if (d.suppressClick) {
      d.suppressClick = false;

      return;
    }
    propsRef.current.onClick(hour, minute);
  }, []);

  return {
    containerRef,
    previewRef,
    handleMouseDown,
    handleTouchStart,
    handleTouchCancel,
    handleSlotClick
  };
}
