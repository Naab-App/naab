import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { createPortal } from 'react-dom';
import type {
  BigCalendarProps,
  CalendarEvent,
  RangeDays
} from '@/@types/common/big-calendar';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useNavigate } from '@tanstack/react-router';
import { addDays, addMinutes, differenceInMinutes, parseISO } from 'date-fns';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CalendarContext } from '@/components/common/big-calendar/calendar-context';
import { MIN_BADGE_HEIGHT_PX } from '@/components/common/big-calendar/dnd/draggable-event-badge';
import { DragMoveMonitor } from '@/components/common/big-calendar/drag-move-monitor';
import { CalendarHeader } from '@/components/common/big-calendar/header/calendar-header';
import { MonthEventBadge } from '@/components/common/big-calendar/shared/month-event-badge';
import { CalendarDoctorView } from '@/components/common/big-calendar/views/doctor-view/calendar-doctor-view';
import { CalendarMonthView } from '@/components/common/big-calendar/views/month-view/calendar-month-view';
import { CalendarRangeView } from '@/components/common/big-calendar/views/range-view/calendar-range-view';
import { Kbd } from '@/components/ui/kbd';
import { useBigCalendar } from '@/hooks/common/big-calendar';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';
import { useBigCalendarPageStore } from '@/stores/big-calendar-page';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  DEFAULT_VISIBLE_HOURS,
  DEFAULT_WORKING_HOURS,
  MINUTES_PER_SNAP,
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes,
  filterEventsByView,
  getConflictingEvents,
  getMaxResizeEndTime,
  getMinResizeStartTime,
  getPixelsPerHour
} from '@/utils/common/big-calendar';
import { getAdjacentCalendarZoom } from '@/utils/common/calendar-zoom';
import { cn } from '@/utils/common/cn';

interface PendingMoveOverride {
  startDate: string;
  endDate: string;
  dentistId?: string;
  setAt: number;
}

const DEFAULT_DRAG_DURATION_MINUTES = MINUTES_PER_SNAP * 2;
const PENDING_OVERRIDE_CONFIRMATION_MS = 5000;
const PENDING_OVERRIDE_EXPIRATION_MS = 30000;
const DRAG_OVERLAY_Z_INDEX = 19;

function isEventEditLocked(event: CalendarEvent | null | undefined): boolean {
  if (!event) return false;

  return Boolean(event.isReadOnly);
}

function getMoveDurationMinutes(calendarEvent: CalendarEvent): number {
  const originalStart = parseISO(calendarEvent.startDate);
  const originalEnd = parseISO(calendarEvent.endDate);
  const duration = differenceInMinutes(originalEnd, originalStart);
  if (!Number.isFinite(duration) || duration <= 0) {
    return DEFAULT_DRAG_DURATION_MINUTES;
  }

  return duration;
}

function BigCalendarComponent(props: BigCalendarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const direction = useDirection();
  const { isMobile, isBelow } = useBreakpoint();
  const calendarZoom = useUserPreferencesStore(
    (s) => s.appearance.calendarZoom
  );
  const setAppearance = useUserPreferencesStore((state) => state.setAppearance);
  const pixelsPerHour = getPixelsPerHour(calendarZoom);
  const registerBigCalendarPage = useBigCalendarPageStore(
    (state) => state.register
  );
  const unregisterBigCalendarPage = useBigCalendarPageStore(
    (state) => state.unregister
  );
  const [hideEscapeHint, setHideEscapeHint] = useState(true);
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [activeEventId, setActiveEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [draggedOverlaySize, setDraggedOverlaySize] = useState({
    height: 0,
    width: 0
  });
  const [previewDeltaMinutes, setPreviewDeltaMinutes] = useState(0);
  const [pendingMoves, setPendingMoves] = useState<
    Map<CalendarEvent['id'], PendingMoveOverride>
  >(new Map());
  const [pendingResizes, setPendingResizes] = useState<
    Map<
      CalendarEvent['id'],
      { startDate?: string; endDate: string; setAt: number }
    >
  >(new Map());
  const [selectedEventIds, setSelectedEventIds] = useState<
    Set<CalendarEvent['id']>
  >(() => new Set());
  const [isDraggingEvent, setIsDraggingEvent] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const zoomAnchorRef = useRef<{
    centerHours: number;
    viewport: HTMLElement;
  } | null>(null);
  const headerShieldRectRef = useRef<DOMRect | null>(null);
  const clearActiveEventIdRafRef = useRef<number | null>(null);
  const targetDoctorIdRef = useRef<string | null>(null);
  const eventsForDragRef = useRef<CalendarEvent[]>(props.events);

  const setTargetDoctorId = useCallback((doctorId: string | null) => {
    targetDoctorIdRef.current = doctorId;
  }, []);

  const clearActiveEventIdImmediately = useCallback(() => {
    if (clearActiveEventIdRafRef.current !== null) {
      cancelAnimationFrame(clearActiveEventIdRafRef.current);
      clearActiveEventIdRafRef.current = null;
    }
    setActiveEventId(null);
  }, []);

  const clearActiveEventIdNextFrame = useCallback(() => {
    if (clearActiveEventIdRafRef.current !== null) {
      cancelAnimationFrame(clearActiveEventIdRafRef.current);
    }
    clearActiveEventIdRafRef.current = requestAnimationFrame(() => {
      clearActiveEventIdRafRef.current = null;
      setActiveEventId(null);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (clearActiveEventIdRafRef.current !== null) {
        cancelAnimationFrame(clearActiveEventIdRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    registerBigCalendarPage();

    return unregisterBigCalendarPage;
  }, [registerBigCalendarPage, unregisterBigCalendarPage]);

  const {
    isFullScreen,
    onFullScreenToggle,
    onEventDrop,
    onEventResize,
    onEventDoctorChange,
    onEventsDelete,
    onEventPress
  } = props;

  const effectiveRangeDays = isMobile ? 1 : props.rangeDays;

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 3 }
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 10 }
    })
  );

  const workingHours = props.workingHours ?? DEFAULT_WORKING_HOURS;
  const doctorById = useMemo(
    () =>
      new Map(
        (props.doctors ?? []).map((doctor) => [doctor.id, doctor] as const)
      ),
    [props.doctors]
  );

  const calculateSnappedMinutes = useCallback(
    (deltaY: number, originalStartDate: Date): number => {
      return calculateSnappedMoveMinutes(
        deltaY,
        originalStartDate,
        pixelsPerHour
      );
    },
    [pixelsPerHour]
  );

  const calculateResizeMinutes = useCallback(
    (deltaY: number, calendarEvent: CalendarEvent | null): number => {
      if (!calendarEvent) {
        const rawMinutes = (deltaY / pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }
      const startDate = parseISO(calendarEvent.startDate);
      const endDate = parseISO(calendarEvent.endDate);

      return calculateSnappedResizeMinutes(
        deltaY,
        endDate,
        startDate,
        pixelsPerHour
      );
    },
    [pixelsPerHour]
  );

  const calculateResizeTopMinutes = useCallback(
    (deltaY: number, calendarEvent: CalendarEvent | null): number => {
      if (!calendarEvent) {
        const rawMinutes = (deltaY / pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }
      const startDate = parseISO(calendarEvent.startDate);
      const endDate = parseISO(calendarEvent.endDate);

      return calculateSnappedResizeTopMinutes(
        deltaY,
        startDate,
        endDate,
        pixelsPerHour
      );
    },
    [pixelsPerHour]
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const calendarEvent = event.active.data.current?.event as
      | CalendarEvent
      | undefined;
    const type = event.active.data.current?.type as
      | 'move'
      | 'resize'
      | 'resize-top'
      | undefined;
    const getHeight = event.active.data.current?.getHeight as
      | (() => number)
      | undefined;

    if (!calendarEvent || !type || isEventEditLocked(calendarEvent)) {
      return;
    }

    headerShieldRectRef.current =
      headerRef.current?.getBoundingClientRect() ?? null;
    setIsDraggingEvent(true);

    if (type === 'move') {
      if (clearActiveEventIdRafRef.current !== null) {
        cancelAnimationFrame(clearActiveEventIdRafRef.current);
        clearActiveEventIdRafRef.current = null;
      }
      setActiveEvent(calendarEvent);
      setActiveEventId(calendarEvent.id);
      const initialRect = event.active.rect.current.initial;
      const measuredHeight = initialRect?.height ?? getHeight?.() ?? 0;
      const measuredWidth = initialRect?.width ?? 0;
      setDraggedOverlaySize({
        height: measuredHeight,
        width: measuredWidth
      });
      setPreviewDeltaMinutes(0);
    }
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      headerShieldRectRef.current = null;
      const calendarEvent = event.active.data.current?.event as
        | CalendarEvent
        | undefined;
      const type = event.active.data.current?.type as
        | 'move'
        | 'resize'
        | 'resize-top'
        | undefined;

      if (calendarEvent && isEventEditLocked(calendarEvent)) {
        setIsDraggingEvent(false);
        setActiveEvent(null);
        clearActiveEventIdImmediately();
        setTargetDoctorId(null);
        setPreviewDeltaMinutes(0);

        return;
      }

      if (type === 'move') {
        const gridElement = document.querySelector(
          '[data-calendar-grid]'
        ) as HTMLElement;
        const renderedRangeDays =
          gridElement?.childElementCount ?? props.rangeDays ?? 1;
        let dayOffset = 0;

        if (gridElement && renderedRangeDays > 1) {
          const columnWidth = gridElement.offsetWidth / renderedRangeDays;
          const deltaX = direction === 'rtl' ? -event.delta.x : event.delta.x;
          const rawOffset = Math.round(deltaX / columnWidth);
          dayOffset = Math.max(
            -(renderedRangeDays - 1),
            Math.min(renderedRangeDays - 1, rawOffset)
          );
        }

        const originalStart = calendarEvent
          ? parseISO(calendarEvent.startDate)
          : new Date();
        const snappedMinutes = calculateSnappedMinutes(
          event.delta.y,
          originalStart
        );

        const originalDoctorId = calendarEvent?.dentistId;
        const currentTargetDoctorId = targetDoctorIdRef.current;
        const doctorChanged =
          currentTargetDoctorId &&
          originalDoctorId &&
          currentTargetDoctorId !== originalDoctorId;
        const hasTimeChange = snappedMinutes !== 0 || dayOffset !== 0;

        let pendingCallback: (() => void) | null = null;

        if (calendarEvent && (hasTimeChange || doctorChanged)) {
          const events = eventsForDragRef.current;
          const duration = getMoveDurationMinutes(calendarEvent);
          const newStartDate = addMinutes(
            addDays(originalStart, dayOffset),
            snappedMinutes
          );
          const newEndDate = addMinutes(newStartDate, duration);

          const effectiveDentistId = doctorChanged
            ? currentTargetDoctorId
            : calendarEvent.dentistId;

          const conflicts = getConflictingEvents(
            events,
            newStartDate,
            newEndDate,
            effectiveDentistId,
            calendarEvent.patientId,
            calendarEvent.id
          );

          if (conflicts.length > 0) {
            toast.error(t('bigCalendar.conflicts.timeSlotConflict'));
            setIsDraggingEvent(false);
            setActiveEvent(null);
            clearActiveEventIdNextFrame();
            setTargetDoctorId(null);
            setPreviewDeltaMinutes(0);

            return;
          }

          if (doctorChanged && onEventDoctorChange) {
            setPendingResizes((prev) => {
              if (!prev.has(calendarEvent.id)) return prev;
              const next = new Map(prev);
              next.delete(calendarEvent.id);

              return next;
            });
            setPendingMoves((prev) => {
              const next = new Map(prev);
              next.set(calendarEvent.id, {
                startDate: newStartDate.toISOString(),
                endDate: newEndDate.toISOString(),
                dentistId: currentTargetDoctorId,
                setAt: Date.now()
              });

              return next;
            });
            pendingCallback = () =>
              onEventDoctorChange(
                calendarEvent,
                currentTargetDoctorId,
                newStartDate,
                newEndDate
              );
          } else if (hasTimeChange) {
            setPendingResizes((prev) => {
              if (!prev.has(calendarEvent.id)) return prev;
              const next = new Map(prev);
              next.delete(calendarEvent.id);

              return next;
            });
            setPendingMoves((prev) => {
              const next = new Map(prev);
              next.set(calendarEvent.id, {
                startDate: newStartDate.toISOString(),
                endDate: newEndDate.toISOString(),
                setAt: Date.now()
              });

              return next;
            });
            pendingCallback = () =>
              onEventDrop?.(calendarEvent, newStartDate, newEndDate);
          }
        }

        setIsDraggingEvent(false);
        setActiveEvent(null);
        clearActiveEventIdNextFrame();
        setTargetDoctorId(null);
        setPreviewDeltaMinutes(0);

        pendingCallback?.();
      } else if (type === 'resize') {
        const snappedMinutes = calculateResizeMinutes(
          event.delta.y,
          calendarEvent ?? null
        );

        let resizeCallback: (() => void) | null = null;

        if (calendarEvent && snappedMinutes !== 0) {
          const originalEnd = parseISO(calendarEvent.endDate);
          let newEndDate = addMinutes(originalEnd, snappedMinutes);

          const maxEndTime = getMaxResizeEndTime(
            eventsForDragRef.current,
            calendarEvent.id,
            calendarEvent.dentistId,
            calendarEvent.patientId,
            originalEnd,
            'none'
          );

          if (newEndDate > maxEndTime) {
            newEndDate = maxEndTime;
          }

          const originalStart = parseISO(calendarEvent.startDate);
          if (newEndDate <= originalStart) {
            setIsDraggingEvent(false);

            return;
          }

          setPendingResizes((prev) => {
            const next = new Map(prev);
            next.set(calendarEvent.id, {
              endDate: newEndDate.toISOString(),
              setAt: Date.now()
            });

            return next;
          });
          resizeCallback = () =>
            onEventResize?.(calendarEvent, originalStart, newEndDate);
        }

        setIsDraggingEvent(false);
        clearActiveEventIdImmediately();
        resizeCallback?.();
      } else if (type === 'resize-top') {
        const snappedMinutes = calculateResizeTopMinutes(
          event.delta.y,
          calendarEvent ?? null
        );

        let resizeCallback: (() => void) | null = null;

        if (calendarEvent && snappedMinutes !== 0) {
          const originalStart = parseISO(calendarEvent.startDate);
          let newStartDate = addMinutes(originalStart, snappedMinutes);

          const minStartTime = getMinResizeStartTime(
            eventsForDragRef.current,
            calendarEvent.id,
            calendarEvent.dentistId,
            calendarEvent.patientId,
            originalStart,
            'none'
          );

          if (newStartDate < minStartTime) {
            newStartDate = minStartTime;
          }

          const originalEnd = parseISO(calendarEvent.endDate);
          if (newStartDate >= originalEnd) {
            setIsDraggingEvent(false);

            return;
          }

          setPendingResizes((prev) => {
            const next = new Map(prev);
            next.set(calendarEvent.id, {
              startDate: newStartDate.toISOString(),
              endDate: originalEnd.toISOString(),
              setAt: Date.now()
            });

            return next;
          });
          resizeCallback = () =>
            onEventResize?.(calendarEvent, newStartDate, originalEnd);
        }

        setIsDraggingEvent(false);
        clearActiveEventIdImmediately();
        resizeCallback?.();
      } else {
        setIsDraggingEvent(false);
        clearActiveEventIdImmediately();
      }
    },
    [
      calculateSnappedMinutes,
      calculateResizeMinutes,
      calculateResizeTopMinutes,
      clearActiveEventIdImmediately,
      clearActiveEventIdNextFrame,
      onEventDrop,
      onEventResize,
      onEventDoctorChange,
      props.rangeDays,
      direction,
      setTargetDoctorId,
      t
    ]
  );

  const handleDragCancel = useCallback(() => {
    headerShieldRectRef.current = null;
    setIsDraggingEvent(false);
    setActiveEvent(null);
    clearActiveEventIdImmediately();
    setTargetDoctorId(null);
    setPreviewDeltaMinutes(0);
  }, [clearActiveEventIdImmediately, setTargetDoctorId]);

  const handlePreviewDeltaChange = useCallback((delta: number) => {
    setPreviewDeltaMinutes(delta);
  }, []);

  useEffect(() => {
    if (!isDraggingEvent) return;

    const handleWheel = (event: WheelEvent) => {
      const rootElement = rootRef.current;
      if (!rootElement) return;

      const viewports = Array.from(
        rootElement.querySelectorAll<HTMLElement>(
          '[data-slot="scroll-area-viewport"]'
        )
      );

      if (viewports.length === 0) return;

      const viewport = viewports.find((candidate) => {
        const rect = candidate.getBoundingClientRect();

        return (
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom
        );
      });

      if (!viewport) return;

      const canScrollY = viewport.scrollHeight > viewport.clientHeight;
      const canScrollX = viewport.scrollWidth > viewport.clientWidth;

      if (!canScrollY && !canScrollX) return;

      if (canScrollY && event.deltaY !== 0) {
        viewport.scrollTop += event.deltaY;
      }

      if (canScrollX) {
        const horizontalDelta =
          event.deltaX !== 0 ? event.deltaX : event.shiftKey ? event.deltaY : 0;

        if (horizontalDelta !== 0) {
          viewport.scrollLeft += horizontalDelta;
        }
      }

      event.preventDefault();
    };

    window.addEventListener('wheel', handleWheel, {
      capture: true,
      passive: false
    });

    return () => {
      window.removeEventListener('wheel', handleWheel, true);
    };
  }, [isDraggingEvent]);

  useEffect(() => {
    if (!isDraggingEvent) return;

    const EDGE_ZONE = 40;
    const MAX_SPEED = 10;

    let lastTouchX = -1;
    let lastTouchY = -1;
    let rafId: number | null = null;

    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) {
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
      }
    };

    const tick = () => {
      if (lastTouchX >= 0 && lastTouchY >= 0) {
        const root = rootRef.current;
        if (root) {
          const viewports = root.querySelectorAll<HTMLElement>(
            '[data-slot="scroll-area-viewport"]'
          );

          for (const viewport of viewports) {
            if (viewport.scrollWidth <= viewport.clientWidth) continue;

            const rect = viewport.getBoundingClientRect();
            if (lastTouchY < rect.top || lastTouchY > rect.bottom) continue;

            const distLeft = lastTouchX - rect.left;
            const distRight = rect.right - lastTouchX;

            if (distLeft >= 0 && distLeft < EDGE_ZONE) {
              const ratio = 1 - distLeft / EDGE_ZONE;
              viewport.scrollBy({ left: -Math.ceil(MAX_SPEED * ratio) });
            } else if (distRight >= 0 && distRight < EDGE_ZONE) {
              const ratio = 1 - distRight / EDGE_ZONE;
              viewport.scrollBy({ left: Math.ceil(MAX_SPEED * ratio) });
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('touchmove', onTouchMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('touchmove', onTouchMove);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isDraggingEvent]);

  const calendarState = useBigCalendar({
    events: props.events,
    users: props.users,
    doctors: props.doctors,
    view: props.view,
    defaultView: props.defaultView,
    onViewChange: props.onViewChange,
    rangeDays: effectiveRangeDays,
    defaultRangeDays: isMobile ? 1 : props.defaultRangeDays,
    onRangeDaysChange: props.onRangeDaysChange,
    selectedDate: props.selectedDate,
    defaultSelectedDate: props.defaultSelectedDate,
    onSelectedDateChange: props.onSelectedDateChange,
    selectedUserId: props.selectedUserId,
    defaultSelectedUserId: props.defaultSelectedUserId,
    onSelectedUserIdChange: props.onSelectedUserIdChange,
    weekStartsOn: props.weekStartsOn ?? 0,
    visibleHours: props.visibleHours ?? DEFAULT_VISIBLE_HOURS,
    workingHours,
    badgeVariant: props.badgeVariant ?? 'colored'
  });

  const eventsWithEditLock = useMemo(
    () => calendarState.events,
    [calendarState.events]
  );

  const filteredEventsWithEditLock = useMemo(
    () => calendarState.filteredEvents,
    [calendarState.filteredEvents]
  );

  const applyPendingOverrides = useCallback(
    (event: CalendarEvent): CalendarEvent => {
      const moveOverride = pendingMoves.get(event.id);
      const resizeOverride = pendingResizes.get(event.id);
      if (!moveOverride && !resizeOverride) return event;
      const overrideDoctor = moveOverride?.dentistId
        ? doctorById.get(moveOverride.dentistId)
        : undefined;
      const resizeStartDate = resizeOverride?.startDate;
      const startDate =
        moveOverride && resizeStartDate
          ? moveOverride.setAt >= resizeOverride.setAt
            ? moveOverride.startDate
            : resizeStartDate
          : (moveOverride?.startDate ?? resizeStartDate ?? event.startDate);
      const resizeEndDate = resizeOverride?.endDate;
      const endDate =
        moveOverride && resizeEndDate
          ? moveOverride.setAt >= resizeOverride.setAt
            ? moveOverride.endDate
            : resizeEndDate
          : (moveOverride?.endDate ?? resizeEndDate ?? event.endDate);

      return {
        ...event,
        startDate,
        endDate,
        dentistId: moveOverride?.dentistId ?? event.dentistId,
        user: moveOverride?.dentistId
          ? {
              ...event.user,
              id: moveOverride.dentistId,
              name: overrideDoctor?.name ?? event.user.name,
              picturePath: overrideDoctor?.avatar ?? event.user.picturePath
            }
          : event.user
      };
    },
    [doctorById, pendingMoves, pendingResizes]
  );

  const eventsWithOverrides = useMemo(() => {
    if (pendingMoves.size === 0 && pendingResizes.size === 0) {
      return eventsWithEditLock;
    }

    return eventsWithEditLock.map(applyPendingOverrides);
  }, [
    applyPendingOverrides,
    eventsWithEditLock,
    pendingMoves.size,
    pendingResizes.size
  ]);

  useEffect(() => {
    eventsForDragRef.current = eventsWithOverrides;
  }, [eventsWithOverrides]);

  const filteredEventsWithOverrides = useMemo(() => {
    if (pendingMoves.size === 0 && pendingResizes.size === 0) {
      return filteredEventsWithEditLock;
    }

    return filterEventsByView(
      eventsWithOverrides,
      calendarState.selectedDate,
      calendarState.selectedUserId,
      calendarState.view,
      calendarState.weekStartsOn,
      calendarState.rangeDays,
      calendarState.timeZone
    );
  }, [
    filteredEventsWithEditLock,
    calendarState.rangeDays,
    calendarState.selectedDate,
    calendarState.selectedUserId,
    calendarState.timeZone,
    calendarState.view,
    calendarState.weekStartsOn,
    eventsWithOverrides,
    pendingMoves.size,
    pendingResizes.size
  ]);

  const selectedEvents = useMemo(() => {
    if (selectedEventIds.size === 0) return [];

    return eventsWithOverrides.filter((event) =>
      selectedEventIds.has(event.id)
    );
  }, [eventsWithOverrides, selectedEventIds]);

  const isEventSelected = useCallback(
    (eventId: CalendarEvent['id']) => selectedEventIds.has(eventId),
    [selectedEventIds]
  );

  const toggleEventSelection = useCallback((event: CalendarEvent) => {
    setSelectedEventIds((prev) => {
      const next = new Set(prev);
      if (next.has(event.id)) {
        next.delete(event.id);
      } else {
        next.add(event.id);
      }

      return next;
    });
  }, []);

  const clearSelectedEvents = useCallback(() => {
    setSelectedEventIds((prev) => (prev.size === 0 ? prev : new Set()));
  }, []);

  const deleteSelectedEvents = useCallback(() => {
    if (!onEventsDelete || selectedEventIds.size === 0) return;
    const deletableEvents = selectedEvents.filter(
      (event) => !isEventEditLocked(event)
    );
    if (deletableEvents.length === 0) return;
    onEventsDelete(deletableEvents);
    clearSelectedEvents();
  }, [
    onEventsDelete,
    selectedEventIds.size,
    selectedEvents,
    clearSelectedEvents
  ]);

  const handleInternalEventPress = useCallback(
    (event: CalendarEvent) => {
      if (onEventPress) {
        onEventPress(event);

        return;
      }
      if (!event.patientId || !event.visitId) return;
      navigate({
        to: '/patients/$patientId',
        params: { patientId: event.patientId },
        search: { tab: 'teeth-diagram', visitId: event.visitId }
      });
    },
    [navigate, onEventPress]
  );

  const contextValue = useMemo(
    () => ({
      pixelsPerHour,
      view: calendarState.view,
      setView: calendarState.setView,
      rangeDays: calendarState.rangeDays,
      setRangeDays: calendarState.setRangeDays,
      selectedDate: calendarState.selectedDate,
      setSelectedDate: calendarState.setSelectedDate,
      selectedUserId: calendarState.selectedUserId,
      setSelectedUserId: calendarState.setSelectedUserId,
      filteredEvents: filteredEventsWithOverrides,
      users: calendarState.users,
      doctors: calendarState.doctors,
      events: eventsWithOverrides,
      workingHours: calendarState.workingHours,
      visibleHours: calendarState.visibleHours,
      badgeVariant: calendarState.badgeVariant,
      weekStartsOn: calendarState.weekStartsOn,
      timeZone: calendarState.timeZone,
      setTimeZone: calendarState.setTimeZone,
      goToToday: calendarState.goToToday,
      goToPrevious: calendarState.goToPrevious,
      goToNext: calendarState.goToNext,
      activeEventId,
      draggedOverlayHeight: draggedOverlaySize.height,
      disableDragDrop: props.disableDragDrop ?? false,
      onEventPress: handleInternalEventPress,
      onEventConfirm: props.onEventConfirm,
      onEventStatusToggle: props.onEventStatusToggle,
      onViewPatientPress: props.onViewPatientPress,
      onMarkLate: props.onMarkLate,
      onPayInvoicePress: props.onPayInvoicePress,
      onShowDetails: props.onShowDetails,
      onEventDrop: props.onEventDrop,
      onEventDoctorChange: props.onEventDoctorChange,
      onEventResize: props.onEventResize,
      onEventsDelete: props.onEventsDelete,
      onDatePress: props.onDatePress,
      onTimeSlotPress: props.onTimeSlotPress,
      onTimeSlotWithDoctorPress: props.onTimeSlotWithDoctorPress,
      canCreateInDoctorColumn: props.canCreateInDoctorColumn,
      onFullScreenToggle: props.onFullScreenToggle,
      isFullScreen: props.isFullScreen,
      classNames: props.classNames,
      renderers: props.renderers,
      showViewSwitcher: props.showViewSwitcher ?? true,
      showDateNavigator: props.showDateNavigator ?? true,
      showFullScreenButton: props.showFullScreenButton ?? false,
      showCountSection: props.showCountSection,
      countValue: props.countValue,
      countLabel: props.countLabel,
      patientsCount: props.patientsCount,
      selectedEventIds,
      isEventSelected,
      toggleEventSelection,
      clearSelectedEvents,
      deleteSelectedEvents,
      setTargetDoctorId
    }),
    [
      pixelsPerHour,
      calendarState.view,
      calendarState.setView,
      calendarState.rangeDays,
      calendarState.setRangeDays,
      calendarState.selectedDate,
      calendarState.setSelectedDate,
      calendarState.selectedUserId,
      calendarState.setSelectedUserId,
      filteredEventsWithOverrides,
      calendarState.users,
      calendarState.doctors,
      eventsWithOverrides,
      calendarState.workingHours,
      calendarState.visibleHours,
      calendarState.badgeVariant,
      calendarState.weekStartsOn,
      calendarState.timeZone,
      calendarState.setTimeZone,
      calendarState.goToToday,
      calendarState.goToPrevious,
      calendarState.goToNext,
      activeEventId,
      draggedOverlaySize.height,
      props.disableDragDrop,
      handleInternalEventPress,
      props.onEventConfirm,
      props.onEventStatusToggle,
      props.onViewPatientPress,
      props.onMarkLate,
      props.onPayInvoicePress,
      props.onShowDetails,
      props.onEventDrop,
      props.onEventDoctorChange,
      props.onEventResize,
      props.onEventsDelete,
      props.onDatePress,
      props.onTimeSlotPress,
      props.onTimeSlotWithDoctorPress,
      props.canCreateInDoctorColumn,
      props.onFullScreenToggle,
      props.isFullScreen,
      props.classNames,
      props.renderers,
      props.showViewSwitcher,
      props.showDateNavigator,
      props.showFullScreenButton,
      props.showCountSection,
      props.countValue,
      props.countLabel,
      props.patientsCount,
      selectedEventIds,
      isEventSelected,
      toggleEventSelection,
      clearSelectedEvents,
      deleteSelectedEvents,
      setTargetDoctorId
    ]
  );

  useEffect(() => {
    if (isFullScreen) {
      document.body.style.overflow = 'hidden';

      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isFullScreen]);

  useEffect(() => {
    if (!isFullScreen) return;
    const showTimer = setTimeout(() => setHideEscapeHint(false), 0);
    const hideTimer = setTimeout(() => setHideEscapeHint(true), 3000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      setHideEscapeHint(true);
    };
  }, [isFullScreen]);

  useHotkey(
    'Escape',
    () => {
      onFullScreenToggle?.();
    },
    {
      enabled: isFullScreen,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  useEffect(() => {
    setSelectedEventIds((prev) => {
      if (prev.size === 0) return prev;
      const visibleIds = new Set(
        filteredEventsWithOverrides.map((event) => event.id)
      );
      const next = new Set(Array.from(prev).filter((id) => visibleIds.has(id)));

      return next.size === prev.size ? prev : next;
    });
  }, [filteredEventsWithOverrides]);

  useEffect(() => {
    if (pendingMoves.size === 0) return;
    setPendingMoves((prev) => {
      const next = new Map(prev);
      let changed = false;
      const now = Date.now();
      calendarState.events.forEach((event) => {
        const override = next.get(event.id);
        const hasMatchingOverride =
          override !== undefined &&
          override.startDate === event.startDate &&
          override.endDate === event.endDate &&
          (override.dentistId === undefined ||
            override.dentistId === event.dentistId);
        if (
          override &&
          ((hasMatchingOverride &&
            now - override.setAt >= PENDING_OVERRIDE_CONFIRMATION_MS) ||
            now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS)
        ) {
          next.delete(event.id);
          changed = true;
        }
      });

      return changed ? next : prev;
    });
  }, [calendarState.events, pendingMoves.size]);

  useEffect(() => {
    if (pendingResizes.size === 0) return;
    setPendingResizes((prev) => {
      const next = new Map(prev);
      let changed = false;
      const now = Date.now();
      calendarState.events.forEach((event) => {
        const override = next.get(event.id);
        if (!override) return;
        const endMatches = override.endDate === event.endDate;
        const startMatches =
          override.startDate === undefined ||
          override.startDate === event.startDate;
        const isConfirmed = endMatches && startMatches;
        if (
          (isConfirmed &&
            now - override.setAt >= PENDING_OVERRIDE_CONFIRMATION_MS) ||
          now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS
        ) {
          next.delete(event.id);
          changed = true;
        }
      });

      return changed ? next : prev;
    });
  }, [calendarState.events, pendingResizes.size]);

  useEffect(() => {
    if (pendingMoves.size === 0 && pendingResizes.size === 0) return;
    const intervalId = setInterval(() => {
      const now = Date.now();
      setPendingMoves((prev) => {
        if (prev.size === 0) return prev;
        const next = new Map(prev);
        let changed = false;
        prev.forEach((override, eventId) => {
          if (now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS) {
            next.delete(eventId);
            changed = true;
          }
        });

        return changed ? next : prev;
      });
      setPendingResizes((prev) => {
        if (prev.size === 0) return prev;
        const next = new Map(prev);
        let changed = false;
        prev.forEach((override, eventId) => {
          if (now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS) {
            next.delete(eventId);
            changed = true;
          }
        });

        return changed ? next : prev;
      });
    }, 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, [pendingMoves.size, pendingResizes.size]);
  const { view: calendarView, setView: setCalendarView } = calendarState;

  useEffect(() => {
    if (isMobile && calendarView === 'month') {
      setCalendarView('range');
    }
  }, [isMobile, calendarView, setCalendarView]);

  const { view, setRangeDays, goToToday } = calendarState;

  const reservedKeys = useMemo(() => {
    const keys = ['f', 't'];
    if (view === 'range') {
      keys.push('1', '2', '3', '4', '5', '6', '7');
    }

    return keys.join(',');
  }, [view]);

  const handleRootClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.ctrlKey) return;
      clearSelectedEvents();
    },
    [clearSelectedEvents]
  );
  const handleCalendarZoomWheel = useCallback(
    (event: React.WheelEvent<HTMLDivElement>) => {
      if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (isDraggingEvent) return;
      if (view !== 'range' && view !== 'doctor') return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const viewport = target.closest(
        '[data-slot="scroll-area-viewport"]'
      ) as HTMLElement | null;
      const rootElement = rootRef.current;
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
      event.preventDefault();
    },
    [isDraggingEvent, setAppearance, view]
  );

  useLayoutEffect(() => {
    const anchor = zoomAnchorRef.current;
    if (!anchor) return;
    zoomAnchorRef.current = null;

    const newScrollTop =
      anchor.centerHours * pixelsPerHour - anchor.viewport.clientHeight / 2;
    anchor.viewport.scrollTop = Math.max(0, newScrollTop);
  }, [pixelsPerHour]);

  useHotkey(
    'F',
    (event) => {
      if (event.defaultPrevented) {
        return;
      }
      onFullScreenToggle?.();
    },
    {
      ignoreInputs: true
    }
  );

  useHotkey(
    'T',
    (event) => {
      if (event.defaultPrevented) {
        return;
      }
      goToToday();
    },
    {
      ignoreInputs: true
    }
  );

  useHotkey(
    '1',
    (event) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(1 as RangeDays);
    },
    {
      enabled: view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '2',
    (event) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(2 as RangeDays);
    },
    {
      enabled: view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '3',
    (event) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(3 as RangeDays);
    },
    {
      enabled: view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '4',
    (event) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(4 as RangeDays);
    },
    {
      enabled: view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '5',
    (event) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(5 as RangeDays);
    },
    {
      enabled: view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '6',
    (event) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(6 as RangeDays);
    },
    {
      enabled: view === 'range',
      ignoreInputs: true
    }
  );

  useHotkey(
    '7',
    (event) => {
      if (event.defaultPrevented || view !== 'range') {
        return;
      }
      setRangeDays(7 as RangeDays);
    },
    {
      enabled: view === 'range',
      ignoreInputs: true
    }
  );

  return (
    <DndContext
      sensors={sensors}
      autoScroll={{
        layoutShiftCompensation: false,
        acceleration: 10,
        interval: 5,
        threshold: { x: 0.15, y: 0.2 },
        canScroll(element) {
          if (
            element === document.documentElement ||
            element === document.body
          ) {
            return false;
          }

          return true;
        }
      }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <CalendarContext.Provider value={contextValue}>
        <div
          ref={rootRef}
          className={cn(
            'relative isolate flex h-full min-h-0 w-full min-w-0 max-w-full flex-col overflow-hidden',
            props.isFullScreen && 'fixed inset-0 z-50 bg-background',
            props.className,
            props.classNames?.root
          )}
          data-dms-reserved-keys={reservedKeys}
          onClick={handleRootClick}
          onWheel={handleCalendarZoomWheel}
        >
          <div ref={headerRef} className="min-w-0 shrink-0 overflow-x-hidden">
            <CalendarHeader />
          </div>
          <div
            className={cn(
              'relative isolate flex-1 min-h-0 w-full min-w-0 max-w-full overflow-hidden contain-[layout]',
              props.classNames?.viewContainer
            )}
          >
            {calendarState.view === 'month' && <CalendarMonthView />}
            {calendarState.view === 'range' && <CalendarRangeView />}
            {calendarState.view === 'doctor' && <CalendarDoctorView />}
          </div>
          <DragOverlay dropAnimation={null} zIndex={DRAG_OVERLAY_Z_INDEX}>
            {activeEvent && draggedOverlaySize.height > 0 ? (
              <motion.div
                initial={{ scale: 1, rotate: 0 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                style={{
                  width:
                    draggedOverlaySize.width > 0
                      ? draggedOverlaySize.width
                      : undefined,
                  height: Math.max(
                    draggedOverlaySize.height,
                    MIN_BADGE_HEIGHT_PX
                  ),
                  minHeight: MIN_BADGE_HEIGHT_PX,
                  filter: 'drop-shadow(0 8px 16px rgba(0, 0, 0, 0.12))'
                }}
              >
                <MonthEventBadge
                  event={activeEvent}
                  previewDeltaMinutes={previewDeltaMinutes}
                />
              </motion.div>
            ) : null}
          </DragOverlay>
          <DragMoveMonitor
            onPreviewDeltaChange={handlePreviewDeltaChange}
            calculateSnappedMinutes={calculateSnappedMinutes}
          />
          {props.isFullScreen && !isBelow('2xl') && (
            <AnimatePresence>
              {!hideEscapeHint && (
                <motion.div
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="absolute bottom-6 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 flex items-center gap-2 rounded-lg bg-foreground/90 px-4 py-2.5 text-sm text-background shadow-lg backdrop-blur-sm"
                >
                  <Kbd
                    keyId="escape"
                    className="rounded bg-background/20 px-1.5 py-0.5 font-mono text-xs text-background"
                  />
                  <span>{t('bigCalendar.fullScreen.escapeHint')}</span>
                </motion.div>
              )}
            </AnimatePresence>
          )}
          {activeEvent &&
            headerShieldRectRef.current &&
            createPortal(
              <div
                className="pointer-events-none fixed z-[41] overflow-hidden bg-background"
                style={{
                  top: headerShieldRectRef.current.top,
                  left: headerShieldRectRef.current.left,
                  width: headerShieldRectRef.current.width,
                  height: headerShieldRectRef.current.height
                }}
              >
                <CalendarHeader />
              </div>,
              document.body
            )}
        </div>
      </CalendarContext.Provider>
    </DndContext>
  );
}

export const BigCalendar = memo(BigCalendarComponent);
BigCalendar.displayName = 'BigCalendar';
