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
import { CalendarHeader } from '@/components/common/big-calendar/header/calendar-header';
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
  CALENDAR_TOUCH_DRAG_ACTIVATION_DELAY_MS,
  CALENDAR_TOUCH_DRAG_HOLD_TOLERANCE_PX
} from '@/constants/common/big-calendar-dnd';
import {
  prepareEventVisitHighlight,
  useBigCalendar,
  useBigCalendarContextValue,
  useCalendarDragHandlers,
  useCalendarEventsWithOverrides,
  useCalendarHeaderProps,
  useCalendarHotkeys,
  useCalendarZoom,
  useDragScroll,
  useEscapeCancelAction,
  useEventSelection,
  usePatientArrivalOptimistic
} from '@/hooks/common/big-calendar';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  DEFAULT_VISIBLE_HOURS,
  DEFAULT_WORKING_HOURS
} from '@/utils/common/big-calendar';
import { cn } from '@/utils/common/cn';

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

  const escapeCancelAction = useEscapeCancelAction();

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

  useDragScroll(dragHandlers.isDraggingEvent, rootRef);

  const canAutoScrollElement = useCallback((element: Element) => {
    return canAutoScrollCalendarElement(element, rootRef.current);
  }, []);

  const {
    events: eventsWithOverrides,
    filteredEvents: filteredEventsWithOverrides
  } = useCalendarEventsWithOverrides({ calendarState, dragHandlers });

  const eventSelection = useEventSelection({
    filteredEvents: filteredEventsWithOverrides,

    eventsWithOverrides,

    onEventsDelete: props.onEventsDelete
  });

  const calendarHeaderProps = useCalendarHeaderProps({
    props,

    calendarState,

    filteredEvents: filteredEventsWithOverrides,

    eventSelection,

    availableViews
  });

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

    [navigate, onEventPress]
  );

  const handleInternalShowDetails = useCallback(
    (event: CalendarEvent) => {
      prepareEventVisitHighlight(event);

      props.onShowDetails?.(event);
    },

    [props.onShowDetails]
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

    hasEscapeCancelAction: escapeCancelAction.hasEscapeCancelAction,

    cancelEscapeCancelAction: escapeCancelAction.cancelEscapeCancelAction,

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

  const patientArrival = usePatientArrivalOptimistic(eventsWithOverrides);

  const contextValue = useBigCalendarContextValue({
    props,

    calendarState,

    dragHandlers,

    events: eventsWithOverrides,

    filteredEvents: filteredEventsWithOverrides,

    eventSelection,

    isZooming,

    availableViews,

    dayDrillDownView,

    highlightedEventIds: props.highlightedEventIds,

    escapeCancel: escapeCancelAction,

    patientArrival,

    onEventPress: handleInternalEventPress,

    onShowDetails: props.onShowDetails ? handleInternalShowDetails : undefined
  });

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
