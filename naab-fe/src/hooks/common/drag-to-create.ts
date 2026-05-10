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

  const topMinutes = from - firstHour * 60;
  const heightMinutes = to - from;

  return {
    top: `${(topMinutes / 60) * pixelsPerHour}px`,
    height: `${(heightMinutes / 60) * pixelsPerHour}px`
  };
}

export function getPersistedDragToCreatePreviewStyle(
  params: PersistedDragToCreatePreviewStyleParams
) {
  const selection = params.selection;
  if (!selection) {
    return null;
  }
  if (
    params.doctorId &&
    selection.dentistId &&
    selection.dentistId !== params.doctorId
  ) {
    return null;
  }

  const startDate = new Date(selection.startDate);
  if (getDateKeyInTimeZone(startDate, params.timeZone) !== params.dayKey) {
    return null;
  }

  const endDate = new Date(selection.endDate);
  const startTimeParts = getTimePartsInTimeZone(startDate, params.timeZone);
  const endTimeParts = getTimePartsInTimeZone(endDate, params.timeZone);
  const from = startTimeParts.hour * 60 + startTimeParts.minute;
  const to = endTimeParts.hour * 60 + endTimeParts.minute;

  if (to - from < MINUTES_PER_SNAP) {
    return null;
  }

  return getDragToCreatePreviewStyle(
    from,
    to,
    params.firstHour,
    params.pixelsPerHour
  );
}

export function useDragToCreate(props: DragToCreatePropsHook) {
  const { canCreate, firstHour, pixelsPerHour, onRangeSelect, onClick } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startMinuteRef = useRef(0);
  const currentMinuteRef = useRef(0);
  const didDragRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const removeWindowListenersRef = useRef<(() => void) | null>(null);
  const lastPreviewStyleKeyRef = useRef<string | null>(null);
  const onRangeSelectRef = useRef(onRangeSelect);
  onRangeSelectRef.current = onRangeSelect;
  const firstHourRef = useRef(firstHour);
  firstHourRef.current = firstHour;
  const pixelsPerHourRef = useRef(pixelsPerHour);
  pixelsPerHourRef.current = pixelsPerHour;

  const hidePreviewElement = useCallback(() => {
    const previewElement = previewRef.current;
    if (previewElement) {
      previewElement.style.display = 'none';
    }
    containerRef.current?.removeAttribute('data-drag-to-create-active');
    lastPreviewStyleKeyRef.current = null;
  }, []);

  const updatePreviewElement = useCallback(
    (currentMinute: number) => {
      const previewElement = previewRef.current;
      if (!previewElement) return;

      const previewStyle = getDragToCreatePreviewStyle(
        startMinuteRef.current,
        currentMinute,
        firstHourRef.current,
        pixelsPerHourRef.current
      );

      if (!previewStyle) {
        hidePreviewElement();

        return;
      }

      const styleKey = `${previewStyle.top}:${previewStyle.height}`;
      if (lastPreviewStyleKeyRef.current !== styleKey) {
        previewElement.style.top = previewStyle.top;
        previewElement.style.height = previewStyle.height;
        lastPreviewStyleKeyRef.current = styleKey;
      }

      previewElement.style.display = 'block';
      containerRef.current?.setAttribute('data-drag-to-create-active', 'true');
    },
    [hidePreviewElement]
  );

  const clearPreview = useCallback(() => {
    isDraggingRef.current = false;
    didDragRef.current = false;
    hidePreviewElement();
    removeWindowListenersRef.current?.();
    removeWindowListenersRef.current = null;
  }, [hidePreviewElement]);

  const cancelDragToCreate = useCallback(() => {
    if (!isDraggingRef.current) return;
    suppressNextClickRef.current = true;
    clearPreview();
  }, [clearPreview]);

  useEffect(() => {
    const onLongPressPan = () => {
      if (isDraggingRef.current) {
        cancelDragToCreate();
      }
    };

    window.addEventListener(CALENDAR_CANCEL_SLOT_DRAG_EVENT, onLongPressPan);

    return () => {
      window.removeEventListener(
        CALENDAR_CANCEL_SLOT_DRAG_EVENT,
        onLongPressPan
      );
    };
  }, [cancelDragToCreate]);

  const getMinuteFromY = useCallback((clientY: number): number => {
    const container = containerRef.current;
    if (!container) return 0;

    const rect = container.getBoundingClientRect();
    const y = clientY - rect.top;
    const rawMinutes =
      firstHourRef.current * 60 + (y / pixelsPerHourRef.current) * 60;
    const snapped =
      Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;

    return Math.max(0, Math.min(24 * 60, snapped));
  }, []);

  const attachWindowListeners = useCallback(() => {
    removeWindowListenersRef.current?.();

    const handleMouseMove = (event: MouseEvent) => {
      if (!isDraggingRef.current) return;

      const minute = getMinuteFromY(event.clientY);
      if (minute !== startMinuteRef.current) {
        didDragRef.current = true;
      }
      if (minute === currentMinuteRef.current) return;

      currentMinuteRef.current = minute;
      updatePreviewElement(minute);
    };

    const handleMouseUp = (event: MouseEvent) => {
      if (!isDraggingRef.current) return;

      const endMinute = getMinuteFromY(event.clientY);

      if (didDragRef.current) {
        suppressNextClickRef.current = true;
        const from = Math.min(startMinuteRef.current, endMinute);
        const to = Math.max(startMinuteRef.current, endMinute);

        if (to - from >= MINUTES_PER_SNAP) {
          onRangeSelectRef.current(from, to);
        }
      }

      clearPreview();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !isDraggingRef.current) return;

      event.preventDefault();
      event.stopPropagation();
      cancelDragToCreate();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('keydown', handleKeyDown, true);

    removeWindowListenersRef.current = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [cancelDragToCreate, clearPreview, getMinuteFromY, updatePreviewElement]);

  const handleMouseDown = useCallback(
    (event: React.MouseEvent) => {
      if (!canCreate) return;
      if (event.button !== 0) return;

      const minute = getMinuteFromY(event.clientY);
      isDraggingRef.current = true;
      startMinuteRef.current = minute;
      currentMinuteRef.current = minute;
      didDragRef.current = false;
      attachWindowListeners();
    },
    [attachWindowListeners, canCreate, getMinuteFromY]
  );

  useEffect(() => clearPreview, [clearPreview]);

  const handleSlotClick = useCallback(
    (hour: number, minute: number) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;

        return;
      }
      onClick(hour, minute);
    },
    [onClick]
  );

  return {
    containerRef,
    previewRef,
    handleMouseDown,
    handleSlotClick
  };
}
