import { useCallback, useEffect, useRef } from 'react';
import { CALENDAR_CANCEL_SLOT_DRAG_EVENT } from '@/constants/common/calendar-long-press-pan';
import type { PendingVisitCreateSelection } from '@/stores/pending-visit-create';
import { MINUTES_PER_SNAP } from '@/utils/common/big-calendar';
import {
  getDateKeyInTimeZone,
  getTimePartsInTimeZone
} from '@/utils/common/time-zone';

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
  const propsRef = useRef(props);
  propsRef.current = props;
  const removeListenersRef = useRef<(() => void) | null>(null);

  const hidePreview = useCallback(() => {
    const el = previewRef.current;
    if (el) el.style.display = 'none';
    containerRef.current?.removeAttribute('data-drag-to-create-active');
    dragRef.current.previewKey = null;
  }, []);

  const clearDrag = useCallback(() => {
    const d = dragRef.current;
    d.active = false;
    d.didDrag = false;
    hidePreview();
    removeListenersRef.current?.();
    removeListenersRef.current = null;
  }, [hidePreview]);

  const cancelDrag = useCallback(() => {
    if (!dragRef.current.active) return;
    dragRef.current.suppressClick = true;
    clearDrag();
  }, [clearDrag]);

  const getMinuteFromY = useCallback((clientY: number) => {
    const container = containerRef.current;
    if (!container) return 0;
    const { firstHour, pixelsPerHour } = propsRef.current;
    const y = clientY - container.getBoundingClientRect().top;
    const raw = firstHour * 60 + (y / pixelsPerHour) * 60;
    const snapped = Math.round(raw / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;

    return Math.max(0, Math.min(24 * 60, snapped));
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
      containerRef.current?.setAttribute('data-drag-to-create-active', 'true');
    },
    [hidePreview]
  );

  const attachWindowListeners = useCallback(() => {
    removeListenersRef.current?.();

    const onMove = (event: MouseEvent) => {
      const d = dragRef.current;
      if (!d.active) return;
      const minute = getMinuteFromY(event.clientY);
      if (minute !== d.startMinute) d.didDrag = true;
      if (minute === d.currentMinute) return;
      d.currentMinute = minute;
      updatePreview(minute);
    };

    const onUp = (event: MouseEvent) => {
      const d = dragRef.current;
      if (!d.active) return;
      const endMinute = getMinuteFromY(event.clientY);
      if (d.didDrag) {
        d.suppressClick = true;
        const from = Math.min(d.startMinute, endMinute);
        const to = Math.max(d.startMinute, endMinute);
        if (to - from >= MINUTES_PER_SNAP) {
          propsRef.current.onRangeSelect(from, to);
        }
      }
      clearDrag();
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
  }, [cancelDrag, clearDrag, getMinuteFromY, updatePreview]);

  useEffect(() => {
    const onCancel = () => {
      if (dragRef.current.active) cancelDrag();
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
    handleSlotClick
  };
}
