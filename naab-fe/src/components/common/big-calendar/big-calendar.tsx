import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  BigCalendarProps,
  CalendarEvent,
  CalendarView
} from '@/@types/common/big-calendar';
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import { UsersIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { canAutoScrollCalendarElement } from '@/components/common/big-calendar/calendar-auto-scroll';
import { CalendarContext } from '@/components/common/big-calendar/calendar-context';
import { CalendarDragOverlay } from '@/components/common/big-calendar/calendar-drag-overlay';
import { MIN_BADGE_HEIGHT_PX } from '@/components/common/big-calendar/dnd/draggable-event-badge';
import {
  CALENDAR_TOUCH_DRAG_ACTIVATION_DELAY_MS,
  CALENDAR_TOUCH_DRAG_HOLD_TOLERANCE_PX
} from '@/constants/common/big-calendar-dnd';
import {
  CalendarHeader,
  type CalendarHeaderProps
} from '@/components/common/big-calendar/header/calendar-header';
import { CalendarDoctorView } from '@/components/common/big-calendar/views/doctor-view/calendar-doctor-view';
import { CalendarMonthView } from '@/components/common/big-calendar/views/month-view/calendar-month-view';
import { CalendarRangeView } from '@/components/common/big-calendar/views/range-view/calendar-range-view';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Kbd } from '@/components/ui/kbd';
import {
  useBigCalendar,
  useCalendarDragHandlers,
  useCalendarHotkeys,
  useCalendarZoom,
  useDragScroll,
  useEventSelection
} from '@/hooks/common/big-calendar';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  DEFAULT_VISIBLE_HOURS,
  DEFAULT_WORKING_HOURS,
  filterEventsByView
} from '@/utils/common/big-calendar';
import { cn } from '@/utils/common/cn';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';

const CALENDAR_VIEW_ORDER: readonly CalendarView[] = [
  'range',
  'month',
  'doctor'
];

function resolveAvailableViews(
  views: BigCalendarProps['availableViews']
): readonly CalendarView[] {
  if (!views) {
    return CALENDAR_VIEW_ORDER;
  }

  const orderedViews = CALENDAR_VIEW_ORDER.filter((view) =>
    views.includes(view)
  );

  return orderedViews.length > 0 ? orderedViews : CALENDAR_VIEW_ORDER;
}

function BigCalendarComponent(props: BigCalendarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const direction = useDirection();
  const { isMobile, isBelow } = useBreakpoint();
  const calendarZoom = useUserPreferencesStore(
    (s) => s.appearance.calendarZoom
  );
  const registerBigCalendarPage = usePageCapabilitiesStore(
    (state) => state.registerBigCalendarPage
  );
  const unregisterBigCalendarPage = usePageCapabilitiesStore(
    (state) => state.unregisterBigCalendarPage
  );
  const [hideEscapeHint, setHideEscapeHint] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const escapeCancelActionRef = useRef<(() => void) | null>(null);
  const [hasEscapeCancelAction, setHasEscapeCancelAction] = useState(false);

  const { isFullScreen, onFullScreenToggle, onEventPress } = props;
  const isInteractive = props.isInteractive ?? true;
  const effectiveRangeDays = isMobile ? 1 : props.rangeDays;
  const availableViews = useMemo(
    () => resolveAvailableViews(props.availableViews),
    [props.availableViews]
  );
  const fallbackView = availableViews[0] ?? 'range';
  const mobileFallbackView =
    availableViews.find((view) => view !== 'month') ?? fallbackView;
  const dayDrillDownView = availableViews.includes('range')
    ? 'range'
    : availableViews.includes('doctor')
      ? 'doctor'
      : fallbackView;

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 3 }
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: CALENDAR_TOUCH_DRAG_ACTIVATION_DELAY_MS,
        tolerance: CALENDAR_TOUCH_DRAG_HOLD_TOLERANCE_PX
      }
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

  useEffect(() => {
    if (!isInteractive) {
      return;
    }

    registerBigCalendarPage();

    return unregisterBigCalendarPage;
  }, [isInteractive, registerBigCalendarPage, unregisterBigCalendarPage]);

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

  const dragHandlers = useCalendarDragHandlers({
    calendarZoom,
    direction,
    rangeDays: props.rangeDays,
    events: calendarState.events,
    doctorById,
    headerRef,
    onEventDrop: props.onEventDrop,
    onEventResize: props.onEventResize,
    onEventDoctorChange: props.onEventDoctorChange
  });

  const setEscapeCancelAction = useCallback(
    (cancelAction: (() => void) | null) => {
      escapeCancelActionRef.current = cancelAction;
      setHasEscapeCancelAction(!!cancelAction);
    },
    []
  );

  const cancelEscapeCancelAction = useCallback(() => {
    const cancelAction = escapeCancelActionRef.current;
    if (!cancelAction) {
      return false;
    }

    escapeCancelActionRef.current = null;
    setHasEscapeCancelAction(false);
    cancelAction();

    return true;
  }, []);

  useDragScroll(dragHandlers.isDraggingEvent, rootRef);

  const canAutoScrollElement = useCallback((element: Element) => {
    return canAutoScrollCalendarElement(element, rootRef.current);
  }, []);

  const eventsWithOverrides = useMemo(() => {
    if (
      dragHandlers.pendingMoves.size === 0 &&
      dragHandlers.pendingResizes.size === 0
    ) {
      return calendarState.events;
    }

    return calendarState.events.map(dragHandlers.applyPendingOverrides);
  }, [
    dragHandlers.applyPendingOverrides,
    calendarState.events,
    dragHandlers.pendingMoves.size,
    dragHandlers.pendingResizes.size
  ]);

  const filteredEventsWithOverrides = useMemo(() => {
    if (
      dragHandlers.pendingMoves.size === 0 &&
      dragHandlers.pendingResizes.size === 0
    ) {
      return calendarState.filteredEvents;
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
    calendarState.filteredEvents,
    calendarState.rangeDays,
    calendarState.selectedDate,
    calendarState.selectedUserId,
    calendarState.timeZone,
    calendarState.view,
    calendarState.weekStartsOn,
    eventsWithOverrides,
    dragHandlers.pendingMoves.size,
    dragHandlers.pendingResizes.size
  ]);

  const eventSelection = useEventSelection({
    filteredEvents: filteredEventsWithOverrides,
    eventsWithOverrides,
    onEventsDelete: props.onEventsDelete
  });
  const highlightedEventIds = props.highlightedEventIds;
  const isEventHighlighted = useCallback(
    (eventId: CalendarEvent['id']) =>
      highlightedEventIds?.has(eventId) ?? false,
    [highlightedEventIds]
  );

  const calendarHeaderProps = useMemo<CalendarHeaderProps>(
    () => ({
      events: filteredEventsWithOverrides,
      selectedEventIds: eventSelection.selectedEventIds,
      deleteSelectedEvents: eventSelection.deleteSelectedEvents,
      onEventsDelete: props.onEventsDelete,
      showCountSection: props.showCountSection,
      countValue: props.countValue,
      countLabel: props.countLabel,
      headerClassName: props.classNames?.header,
      isFullScreen: props.isFullScreen,
      showDateNavigator: props.showDateNavigator ?? true,
      showViewSwitcher: props.showViewSwitcher ?? true,
      showFullScreenButton: props.showFullScreenButton ?? false,
      renderHeaderActions: props.renderers?.renderHeaderActions,
      dateNavigatorProps: {
        view: calendarState.view,
        selectedDate: calendarState.selectedDate,
        weekStartsOn: calendarState.weekStartsOn,
        rangeDays: calendarState.rangeDays,
        setSelectedDate: calendarState.setSelectedDate,
        goToPrevious: calendarState.goToPrevious,
        goToNext: calendarState.goToNext
      },
      rangeDaysSelectProps: {
        view: calendarState.view,
        rangeDays: calendarState.rangeDays,
        setRangeDays: calendarState.setRangeDays
      },
      viewSwitcherProps: {
        view: calendarState.view,
        setView: calendarState.setView,
        availableViews
      },
      fullScreenButtonProps: {
        isFullScreen: props.isFullScreen,
        onFullScreenToggle: props.onFullScreenToggle
      }
    }),
    [
      filteredEventsWithOverrides,
      eventSelection.selectedEventIds,
      eventSelection.deleteSelectedEvents,
      props.onEventsDelete,
      props.showCountSection,
      props.countValue,
      props.countLabel,
      props.classNames?.header,
      props.isFullScreen,
      props.showDateNavigator,
      props.showViewSwitcher,
      props.showFullScreenButton,
      props.renderers,
      props.onFullScreenToggle,
      calendarState.view,
      calendarState.selectedDate,
      calendarState.weekStartsOn,
      calendarState.rangeDays,
      calendarState.setSelectedDate,
      calendarState.goToPrevious,
      calendarState.goToNext,
      calendarState.setRangeDays,
      calendarState.setView,
      availableViews
    ]
  );

  const prepareEventVisitHighlight = useCallback((event: CalendarEvent) => {
    if (!event.patientId || !event.visitId) {
      return;
    }

    preparePatientVisitHighlight(event.visitId);
  }, []);

  const handleInternalEventPress = useCallback(
    (event: CalendarEvent) => {
      prepareEventVisitHighlight(event);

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
    [navigate, onEventPress, prepareEventVisitHighlight]
  );

  const handleInternalShowDetails = useCallback(
    (event: CalendarEvent) => {
      prepareEventVisitHighlight(event);
      props.onShowDetails?.(event);
    },
    [prepareEventVisitHighlight, props.onShowDetails]
  );

  const { handleCalendarZoomWheel, isZooming } = useCalendarZoom({
    view: calendarState.view,
    isDraggingEvent: dragHandlers.isDraggingEvent,
    pixelsPerHour: dragHandlers.pixelsPerHour,
    rootRef
  });

  const { view: calendarView, setView: setCalendarView } = calendarState;

  useEffect(() => {
    if (!availableViews.includes(calendarView)) {
      setCalendarView(isMobile ? mobileFallbackView : fallbackView);

      return;
    }

    if (
      isMobile &&
      calendarView === 'month' &&
      mobileFallbackView !== 'month'
    ) {
      setCalendarView(mobileFallbackView);
    }
  }, [
    availableViews,
    calendarView,
    fallbackView,
    isMobile,
    mobileFallbackView,
    setCalendarView
  ]);

  const reservedKeys = useCalendarHotkeys({
    enabled: isInteractive,
    view: calendarState.view,
    isFullScreen,
    onFullScreenToggle,
    isEventInteractionActive: dragHandlers.isEventInteractionActive,
    hasEscapeCancelAction,
    cancelEscapeCancelAction,
    goToToday: calendarState.goToToday,
    setRangeDays: calendarState.setRangeDays
  });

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

  const handleRootClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.ctrlKey) return;
      eventSelection.clearSelectedEvents();
    },
    [eventSelection.clearSelectedEvents]
  );

  const [pendingPatientArrivalByEventId, setPendingPatientArrivalByEventId] =
    useState<Map<string, boolean>>(() => new Map());

  const setPendingPatientArrival = useCallback(
    (eventId: CalendarEvent['id'], patientArrived: boolean) => {
      setPendingPatientArrivalByEventId((prev) => {
        const next = new Map(prev);
        next.set(String(eventId), patientArrived);

        return next;
      });
    },
    []
  );

  const getEffectivePatientArrived = useCallback(
    (event: CalendarEvent) => {
      const key = String(event.id);
      if (!pendingPatientArrivalByEventId.has(key)) {
        return event.patientArrived ?? !!event.patientArrivedAt;
      }

      return pendingPatientArrivalByEventId.get(key) ?? false;
    },
    [pendingPatientArrivalByEventId]
  );

  useEffect(() => {
    setPendingPatientArrivalByEventId((prev) => {
      if (prev.size === 0) return prev;
      const eventById = new Map(
        eventsWithOverrides.map((event) => [String(event.id), event] as const)
      );
      const next = new Map(prev);
      let changed = false;
      for (const [id, pendingArrived] of [...next.entries()]) {
        const ev = eventById.get(id);
        if (!ev) {
          next.delete(id);
          changed = true;

          continue;
        }

        const serverArrived = ev.patientArrived ?? !!ev.patientArrivedAt;
        if (pendingArrived === serverArrived) {
          next.delete(id);
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  }, [eventsWithOverrides]);

  const contextValue = useMemo(
    () => ({
      dragOverlay:
        dragHandlers.activeEvent !== null &&
        dragHandlers.draggedOverlaySize.height > 0
          ? {
              event: dragHandlers.activeEvent,
              baseWidth: dragHandlers.draggedOverlaySize.width,
              baseHeight: dragHandlers.draggedOverlaySize.height,
              previewWidth: dragHandlers.draggedOverlayPreviewWidth,
              previewHeight: dragHandlers.draggedOverlayPreviewHeight
            }
          : null,
      pixelsPerHour: dragHandlers.pixelsPerHour,
      isZooming,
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
      activeEventId: dragHandlers.activeEventId,
      draggedOverlayHeight:
        dragHandlers.activeEvent !== null
          ? Math.max(
              dragHandlers.draggedOverlayPreviewHeight ??
                dragHandlers.draggedOverlaySize.height,
              MIN_BADGE_HEIGHT_PX
            )
          : dragHandlers.draggedOverlaySize.height,
      draggedOverlayWidth: dragHandlers.draggedOverlayPreviewWidth,
      sessionOverlapOrderByEventId: dragHandlers.sessionOverlapOrderByEventId,
      disableDragDrop: props.disableDragDrop ?? false,
      onEventPress: handleInternalEventPress,
      onPatientArrivalChange: props.onPatientArrivalChange,
      onViewPatientPress: props.onViewPatientPress,
      onPayInvoicePress: props.onPayInvoicePress,
      onShowDetails: props.onShowDetails
        ? handleInternalShowDetails
        : undefined,
      onEventDrop: props.onEventDrop,
      onEventDoctorChange: props.onEventDoctorChange,
      onEventResize: props.onEventResize,
      onEventsDelete: props.onEventsDelete,
      onDatePress: props.onDatePress,
      onTimeSlotPress: props.onTimeSlotPress,
      onTimeSlotRangeSelect: props.onTimeSlotRangeSelect,
      onTimeSlotWithDoctorPress: props.onTimeSlotWithDoctorPress,
      onTimeSlotRangeWithDoctorSelect: props.onTimeSlotRangeWithDoctorSelect,
      canCreateInDoctorColumn: props.canCreateInDoctorColumn,
      onFullScreenToggle: props.onFullScreenToggle,
      isFullScreen: props.isFullScreen,
      classNames: props.classNames,
      renderers: props.renderers,
      showViewSwitcher: props.showViewSwitcher ?? true,
      availableViews,
      dayDrillDownView,
      showDateNavigator: props.showDateNavigator ?? true,
      showFullScreenButton: props.showFullScreenButton ?? false,
      showCountSection: props.showCountSection,
      countValue: props.countValue,
      countLabel: props.countLabel,
      patientsCount: props.patientsCount,
      scrollToCurrentTimeKey: props.scrollToCurrentTimeKey,
      selectedEventIds: eventSelection.selectedEventIds,
      isEventSelected: eventSelection.isEventSelected,
      isEventHighlighted,
      toggleEventSelection: eventSelection.toggleEventSelection,
      clearSelectedEvents: eventSelection.clearSelectedEvents,
      deleteSelectedEvents: eventSelection.deleteSelectedEvents,
      setTargetDoctorId: dragHandlers.setTargetDoctorId,
      setActiveMoveLaneSnapshot: dragHandlers.setActiveMoveLaneSnapshot,
      hasEscapeCancelAction,
      setEscapeCancelAction,
      cancelEscapeCancelAction,
      getEffectivePatientArrived,
      setPendingPatientArrival
    }),
    [
      dragHandlers.activeEvent,
      dragHandlers.draggedOverlayPreviewHeight,
      dragHandlers.draggedOverlayPreviewWidth,
      dragHandlers.draggedOverlaySize.height,
      dragHandlers.draggedOverlaySize.width,
      dragHandlers.pixelsPerHour,
      isZooming,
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
      dragHandlers.activeEventId,
      dragHandlers.sessionOverlapOrderByEventId,
      props.disableDragDrop,
      handleInternalEventPress,
      props.onPatientArrivalChange,
      props.onViewPatientPress,
      props.onPayInvoicePress,
      props.onShowDetails,
      handleInternalShowDetails,
      props.onEventDrop,
      props.onEventDoctorChange,
      props.onEventResize,
      props.onEventsDelete,
      props.onDatePress,
      props.onTimeSlotPress,
      props.onTimeSlotRangeSelect,
      props.onTimeSlotWithDoctorPress,
      props.onTimeSlotRangeWithDoctorSelect,
      props.canCreateInDoctorColumn,
      props.onFullScreenToggle,
      props.isFullScreen,
      props.classNames,
      props.renderers,
      props.showViewSwitcher,
      availableViews,
      dayDrillDownView,
      props.showDateNavigator,
      props.showFullScreenButton,
      props.showCountSection,
      props.countValue,
      props.countLabel,
      props.patientsCount,
      props.scrollToCurrentTimeKey,
      isEventHighlighted,
      eventSelection.selectedEventIds,
      eventSelection.isEventSelected,
      eventSelection.toggleEventSelection,
      eventSelection.clearSelectedEvents,
      eventSelection.deleteSelectedEvents,
      dragHandlers.setTargetDoctorId,
      dragHandlers.setActiveMoveLaneSnapshot,
      hasEscapeCancelAction,
      setEscapeCancelAction,
      cancelEscapeCancelAction,
      getEffectivePatientArrived,
      setPendingPatientArrival
    ]
  );

  return (
    <DndContext
      sensors={sensors}
      autoScroll={{
        layoutShiftCompensation: false,
        acceleration: 10,
        interval: 5,
        threshold: { x: 0.15, y: 0.2 },
        canScroll: canAutoScrollElement
      }}
      onDragStart={dragHandlers.handleDragStart}
      onDragEnd={dragHandlers.handleDragEnd}
      onDragCancel={dragHandlers.handleDragCancel}
    >
      <CalendarContext.Provider value={contextValue}>
        <div
          ref={rootRef}
          className={cn(
            'relative isolate flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden',
            props.isFullScreen && 'fixed inset-0 z-50 bg-background',
            props.className,
            props.classNames?.root
          )}
          data-dms-reserved-keys={reservedKeys}
          onClick={isInteractive ? handleRootClick : undefined}
          onWheel={isInteractive ? handleCalendarZoomWheel : undefined}
        >
          <div
            ref={headerRef}
            className="relative z-40 min-w-0 shrink-0 overflow-x-hidden"
          >
            <CalendarHeader {...calendarHeaderProps} />
          </div>
          <div
            className={cn(
              'relative isolate flex-1 min-h-0 w-full min-w-0 overflow-hidden contain-[layout]',
              props.classNames?.viewContainer
            )}
          >
            {props.patientsCount === 0 ? (
              <div className="flex h-full items-center justify-center">
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <UsersIcon className="size-5" />
                    </EmptyMedia>
                    <EmptyTitle>
                      {t('reservations.noPatients.title')}
                    </EmptyTitle>
                    <EmptyDescription>
                      {t('reservations.noPatients.description')}
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </div>
            ) : (
              <>
                {calendarState.view === 'month' && <CalendarMonthView />}
                {calendarState.view === 'range' && <CalendarRangeView />}
                {calendarState.view === 'doctor' && <CalendarDoctorView />}
              </>
            )}
          </div>
          <CalendarDragOverlay />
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
          {dragHandlers.activeEvent &&
            dragHandlers.headerShieldRectRef.current &&
            createPortal(
              <div
                className="pointer-events-none fixed z-41 overflow-hidden bg-background"
                style={{
                  top: dragHandlers.headerShieldRectRef.current.top,
                  left: dragHandlers.headerShieldRectRef.current.left,
                  width: dragHandlers.headerShieldRectRef.current.width,
                  height: dragHandlers.headerShieldRectRef.current.height
                }}
              >
                <CalendarHeader {...calendarHeaderProps} />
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
