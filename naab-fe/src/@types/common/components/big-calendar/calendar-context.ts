import type {
  BigCalendarProps,
  CalendarEvent,
  CalendarView
} from '@/@types/common/big-calendar';
import type { BigCalendarResultHook } from '@/@types/common/components/big-calendar/big-calendar-result';
import type { ActiveMoveLaneSnapshot } from '@/@types/common/components/big-calendar/active-move-lane-snapshot';

interface CalendarDragOverlayState {
  event: CalendarEvent;
  baseWidth: number;
  baseHeight: number;
  previewWidth: number | null;
  previewHeight: number | null;
}

export interface CalendarContextValue extends BigCalendarResultHook {
  dragOverlay: CalendarDragOverlayState | null;
  pixelsPerHour: number;
  isZooming: boolean;
  activeEventId: CalendarEvent['id'] | null;
  draggedOverlayHeight: number;
  draggedOverlayWidth: number | null;
  sessionOverlapOrderByEventId: ReadonlyMap<CalendarEvent['id'], number>;
  disableDragDrop: boolean;
  onEventPress?: (event: CalendarEvent) => void;
  onPatientArrivalChange?: (
    event: CalendarEvent,
    patientArrived: boolean
  ) => void;
  onViewPatientPress?: (event: CalendarEvent) => void;
  onPayInvoicePress?: (event: CalendarEvent) => void;
  onShowDetails?: (event: CalendarEvent) => void;
  onEventDrop?: (
    event: CalendarEvent,
    newStartDate: Date,
    newEndDate: Date
  ) => void;
  onEventDoctorChange?: (
    event: CalendarEvent,
    newDoctorId: string,
    newStartDate: Date,
    newEndDate: Date
  ) => void;
  onEventResize?: (
    event: CalendarEvent,
    newStartDate: Date,
    newEndDate: Date
  ) => void;
  onEventsDelete?: (events: CalendarEvent[]) => void;
  onDatePress?: (date: Date) => void;
  onTimeSlotPress?: (date: Date, hour: number, minute: number) => void;
  onTimeSlotRangeSelect?: (startDate: Date, endDate: Date) => void;
  onTimeSlotWithDoctorPress?: (
    date: Date,
    hour: number,
    minute: number,
    doctorId: string
  ) => void;
  onTimeSlotRangeWithDoctorSelect?: (
    startDate: Date,
    endDate: Date,
    doctorId: string
  ) => void;
  canCreateInDoctorColumn?: (doctorId: string) => boolean;
  onFullScreenToggle?: () => void;
  isFullScreen?: boolean;
  classNames?: BigCalendarProps['classNames'];
  renderers?: BigCalendarProps['renderers'];
  showViewSwitcher: boolean;
  availableViews: readonly CalendarView[];
  dayDrillDownView: CalendarView;
  showDateNavigator: boolean;
  showFullScreenButton: boolean;
  showCountSection?: boolean;
  countValue?: number;
  countLabel?: string;
  patientsCount?: number;
  scrollToCurrentTimeKey?: string | number;
  selectedEventIds: Set<CalendarEvent['id']>;
  isEventSelected: (eventId: CalendarEvent['id']) => boolean;
  isEventHighlighted: (eventId: CalendarEvent['id']) => boolean;
  toggleEventSelection: (event: CalendarEvent) => void;
  clearSelectedEvents: () => void;
  deleteSelectedEvents: () => void;
  setTargetDoctorId: (doctorId: string | null) => void;
  setActiveMoveLaneSnapshot: (snapshot: ActiveMoveLaneSnapshot | null) => void;
  hasEscapeCancelAction: boolean;
  setEscapeCancelAction: (cancelAction: (() => void) | null) => void;
  cancelEscapeCancelAction: () => boolean;
  getEffectivePatientArrived: (event: CalendarEvent) => boolean;
  setPendingPatientArrival: (
    eventId: CalendarEvent['id'],
    patientArrived: boolean
  ) => void;
}
