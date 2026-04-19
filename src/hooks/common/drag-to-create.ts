import { useCallback, useEffect, useRef, useState } from 'react';
import { CALENDAR_CANCEL_SLOT_DRAG_EVENT } from '@/constants/common/calendar-long-press-pan';
import type { PendingVisitCreateSelection } from '@/stores/pending-visit-create';
import { MINUTES_PER_SNAP } from '@/utils/common/big-calendar';
import {
  getDateKeyInTimeZone,
  getTimePartsInTimeZone
} from '@/utils/common/time-zone';

interface DragToCreatePreview {
  startMinute: number;
  currentMinute: number;
}

interface UseDragToCreateOptions {
  canCreate: boolean;
  firstHour: number;
  pixelsPerHour: number;
  onRangeSelect: (startMinute: number, endMinute: number) => void;
  onClick: (hour: number, minute: number) => void;
  setEscapeCancelAction?: (cancelAction: (() => void) | null) => void;
}

interface PersistedDragToCreatePreviewStyleParams {
  selection: PendingVisitCreateSelection | null;
  dayKey: string;
  firstHour: number;
  pixelsPerHour: number;
  timeZone?: string;
  doctorId?: string;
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

  const topMinutes = from - params.firstHour * 60;
  const heightMinutes = to - from;

  return {
    top: `${(topMinutes / 60) * params.pixelsPerHour}px`,
    height: `${(heightMinutes / 60) * params.pixelsPerHour}px`
  };
}

export function useDragToCreate(options: UseDragToCreateOptions) {
  const {
    canCreate,
    firstHour,
    pixelsPerHour,
    onRangeSelect,
    onClick,
    setEscapeCancelAction
  } = options;

  const [preview, setPreview] = useState<DragToCreatePreview | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startMinuteRef = useRef(0);
  const didDragRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const onRangeSelectRef = useRef(onRangeSelect);
  onRangeSelectRef.current = onRangeSelect;
  const firstHourRef = useRef(firstHour);
  firstHourRef.current = firstHour;
  const pixelsPerHourRef = useRef(pixelsPerHour);
  pixelsPerHourRef.current = pixelsPerHour;

  const clearPreview = useCallback(() => {
    isDraggingRef.current = false;
    didDragRef.current = false;
    setPreview(null);
  }, []);

  const cancelDragToCreate = useCallback(() => {
    suppressNextClickRef.current = true;
    clearPreview();
  }, [clearPreview]);

  const isPreviewActive = preview !== null;

  useEffect(() => {
    if (!isPreviewActive) {
      return;
    }

    setEscapeCancelAction?.(cancelDragToCreate);

    return () => {
      setEscapeCancelAction?.(null);
    };
  }, [cancelDragToCreate, isPreviewActive, setEscapeCancelAction]);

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

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseMove = (event: MouseEvent) => {
      if (!isDraggingRef.current) return;

      const minute = getMinuteFromY(event.clientY);
      if (minute !== startMinuteRef.current) {
        didDragRef.current = true;
      }

      setPreview((prev) => {
        if (!prev) return null;
        if (prev.currentMinute === minute) return prev;

        return { ...prev, currentMinute: minute };
      });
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

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [clearPreview, getMinuteFromY]);

  const handleMouseDown = useCallback(
    (event: React.MouseEvent) => {
      if (!canCreate) return;
      if (event.button !== 0) return;

      const minute = getMinuteFromY(event.clientY);
      isDraggingRef.current = true;
      startMinuteRef.current = minute;
      didDragRef.current = false;

      setPreview({ startMinute: minute, currentMinute: minute });
    },
    [canCreate, getMinuteFromY]
  );

  const previewStyle = (() => {
    if (!preview) return null;

    const from = Math.min(preview.startMinute, preview.currentMinute);
    const to = Math.max(preview.startMinute, preview.currentMinute);

    if (to - from < MINUTES_PER_SNAP) return null;

    const topMinutes = from - firstHour * 60;
    const heightMinutes = to - from;

    return {
      top: `${(topMinutes / 60) * pixelsPerHour}px`,
      height: `${(heightMinutes / 60) * pixelsPerHour}px`
    };
  })();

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
    isDragging: preview !== null && didDragRef.current,
    previewStyle,
    handleMouseDown,
    handleSlotClick
  };
}
