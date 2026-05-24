import { useCallback, useMemo } from 'react';
import type {
  BigCalendarProps,
  CalendarEvent,
  CalendarView
} from '@/@types/common/big-calendar';
import type { CalendarContextValue } from '@/@types/common/components/big-calendar/calendar-context';
import { MIN_BADGE_HEIGHT_PX } from '@/components/common/big-calendar/dnd/draggable-event-badge';
import type { BigCalendarResultHook } from '@/hooks/common/big-calendar/big-calendar';
import type { useCalendarDragHandlers } from '@/hooks/common/big-calendar/calendar-drag-handlers';
import type { useEventSelection } from '@/hooks/common/big-calendar/event-selection';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';

interface UseBigCalendarContextValueOptions {
  props: BigCalendarProps;
  calendarState: BigCalendarResultHook;
  dragHandlers: ReturnType<typeof useCalendarDragHandlers>;
  events: CalendarEvent[];
  filteredEvents: CalendarEvent[];
  eventSelection: ReturnType<typeof useEventSelection>;
  isZooming: boolean;
  availableViews: readonly CalendarView[];
  dayDrillDownView: CalendarView;
  highlightedEventIds: BigCalendarProps['highlightedEventIds'];
  escapeCancel: {
    hasEscapeCancelAction: boolean;
    setEscapeCancelAction: (cancelAction: (() => void) | null) => void;
    cancelEscapeCancelAction: () => boolean;
  };
  patientArrival: {
    getEffectivePatientArrived: (event: CalendarEvent) => boolean;
    setPendingPatientArrival: (
      eventId: CalendarEvent['id'],
      patientArrived: boolean
    ) => void;
  };
  onEventPress: (event: CalendarEvent) => void;
  onShowDetails?: (event: CalendarEvent) => void;
}

export function useBigCalendarContextValue(
  options: UseBigCalendarContextValueOptions
): CalendarContextValue {
  const {
    props,
    calendarState,
    dragHandlers,
    events,
    filteredEvents,
    eventSelection,
    isZooming,
    dayDrillDownView,
    highlightedEventIds,
    escapeCancel,
    patientArrival,
    onEventPress,
    onShowDetails
  } = options;

  const isEventHighlighted = useCallback(
    (eventId: CalendarEvent['id']) =>
      highlightedEventIds?.has(eventId) ?? false,
    [highlightedEventIds]
  );

  return useMemo(
    () => ({
      dragOverlay:
        dragHandlers.activeEvent !== null &&
        dragHandlers.draggedOverlaySize.height > 0
          ? {
              event: dragHandlers.activeEvent,
              baseWidth: dragHandlers.draggedOverlaySize.width,
              baseHeight: dragHandlers.draggedOverlaySize.height,
              previewWidth: null,
              previewHeight: null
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
      filteredEvents,
      users: calendarState.users,
      doctors: calendarState.doctors,
      events,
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
              dragHandlers.draggedOverlaySize.height,
              MIN_BADGE_HEIGHT_PX
            )
          : dragHandlers.draggedOverlaySize.height,
      draggedOverlayWidth: null,
      disableDragDrop: props.disableDragDrop ?? false,
      onEventPress,
      onPatientArrivalChange: props.onPatientArrivalChange,
      onViewPatientPress: props.onViewPatientPress,
      onPayInvoicePress: props.onPayInvoicePress,
      onShowDetails,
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
      classNames: props.classNames,
      renderers: props.renderers,
      dayDrillDownView,
      patientsCount: props.patientsCount,
      scrollToCurrentTimeKey: props.scrollToCurrentTimeKey,
      selectedEventIds: eventSelection.selectedEventIds,
      isEventSelected: eventSelection.isEventSelected,
      isEventHighlighted,
      toggleEventSelection: eventSelection.toggleEventSelection,
      clearSelectedEvents: eventSelection.clearSelectedEvents,
      deleteSelectedEvents: eventSelection.deleteSelectedEvents,
      setTargetDoctorId: dragHandlers.setTargetDoctorId,
      hasEscapeCancelAction: escapeCancel.hasEscapeCancelAction,
      setEscapeCancelAction: escapeCancel.setEscapeCancelAction,
      cancelEscapeCancelAction: escapeCancel.cancelEscapeCancelAction,
      getEffectivePatientArrived: patientArrival.getEffectivePatientArrived,
      setPendingPatientArrival: patientArrival.setPendingPatientArrival
    }),
    [
      dragHandlers.activeEvent,
      dragHandlers.draggedOverlaySize.height,
      dragHandlers.draggedOverlaySize.width,
      dragHandlers.pixelsPerHour,
      dragHandlers.activeEventId,
      dragHandlers.setTargetDoctorId,
      isZooming,
      calendarState,
      filteredEvents,
      events,
      props.disableDragDrop,
      props.onPatientArrivalChange,
      props.onViewPatientPress,
      props.onPayInvoicePress,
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
      props.classNames,
      props.renderers,
      props.patientsCount,
      props.scrollToCurrentTimeKey,
      dayDrillDownView,
      onEventPress,
      onShowDetails,
      isEventHighlighted,
      eventSelection.selectedEventIds,
      eventSelection.isEventSelected,
      eventSelection.toggleEventSelection,
      eventSelection.clearSelectedEvents,
      eventSelection.deleteSelectedEvents,
      escapeCancel.hasEscapeCancelAction,
      escapeCancel.setEscapeCancelAction,
      escapeCancel.cancelEscapeCancelAction,
      patientArrival.getEffectivePatientArrived,
      patientArrival.setPendingPatientArrival
    ]
  );
}

export function prepareEventVisitHighlight(event: CalendarEvent) {
  if (!event.patientId || !event.visitId) {
    return;
  }

  preparePatientVisitHighlight(event.visitId);
}
