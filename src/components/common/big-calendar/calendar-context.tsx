import { createContext, useContext } from 'react';
import type {
  BigCalendarProps,
  CalendarEvent
} from '@/@types/common/big-calendar';
import type {
  ActiveMoveLaneSnapshot,
  UseBigCalendarReturn
} from '@/hooks/common/big-calendar';

export interface CalendarDragOverlayState {
  event: CalendarEvent;
  baseWidth: number;
  baseHeight: number;
  previewWidth: number | null;
  previewHeight: number | null;
}

export interface CalendarContextValue extends UseBigCalendarReturn {
  dragOverlay: CalendarDragOverlayState | null;
  pixelsPerHour: number;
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
  showDateNavigator: boolean;
  showFullScreenButton: boolean;
  showCountSection?: boolean;
  countValue?: number;
  countLabel?: string;
  patientsCount?: number;
  selectedEventIds: Set<CalendarEvent['id']>;
  isEventSelected: (eventId: CalendarEvent['id']) => boolean;
  toggleEventSelection: (event: CalendarEvent) => void;
  clearSelectedEvents: () => void;
  deleteSelectedEvents: () => void;
  setTargetDoctorId: (doctorId: string | null) => void;
  setActiveMoveLaneSnapshot: (snapshot: ActiveMoveLaneSnapshot | null) => void;
  hasEscapeCancelAction: boolean;
  setEscapeCancelAction: (cancelAction: (() => void) | null) => void;
  cancelEscapeCancelAction: () => boolean;
  getEffectivePatientArrivedAtIso: (event: CalendarEvent) => string | null;
  setOptimisticPatientArrival: (
    eventId: CalendarEvent['id'],
    arrivedAtIso: string | null
  ) => void;
}

export const CalendarContext = createContext<CalendarContextValue | null>(null);

export function useCalendarContext(): CalendarContextValue {
  const context = useContext(CalendarContext);
  if (!context) {
    throw new Error(
      'useCalendarContext must be used within a CalendarProvider'
    );
  }

  return context;
}
