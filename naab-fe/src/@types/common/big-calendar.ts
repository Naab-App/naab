import type { ReactNode } from 'react';

export type CalendarView = 'range' | 'month' | 'doctor';

export type RangeDays = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type EventColor =
  | 'blue'
  | 'green'
  | 'red'
  | 'yellow'
  | 'purple'
  | 'orange'
  | 'gray';

export type BadgeVariant = 'dot' | 'colored' | 'mixed';

export interface CalendarUser {
  id: string;
  name: string;
  picturePath: string | null;
}

export interface CalendarDoctor {
  id: string;
  name: string;
  avatar: string | null;
  specialty: string;
  color: string;
  isArchived?: boolean;
}

type InvoiceStatus = 'pending' | 'partial' | 'paid';

export interface CalendarEvent {
  id: number | string;
  title?: string | null;
  startDate: string;
  endDate: string;
  patientName: string;
  color: EventColor;
  description: string;
  user: CalendarUser;
  patientId?: string;
  dentistId?: string;
  visitId?: string | null;
  invoiceId?: string | null;
  invoiceStatus?: InvoiceStatus | null;
  isReadOnly?: boolean;
  readOnlyReasons?: Array<'DENTIST_ARCHIVED' | 'PATIENT_ARCHIVED'>;
  isLate?: boolean;
  lateByMinutes?: number | null;
  patientArrived?: boolean | null;
  patientArrivedAt?: string | null;
  status?: string;
}

export interface CalendarCell {
  day: number;
  currentMonth: boolean;
  date: Date;
}

export interface WorkingHours {
  [key: number]: { from: number; to: number };
}

export interface VisibleHours {
  from: number;
  to: number;
}

interface CalendarClassNames {
  root?: string;
  header?: string;
  viewContainer?: string;
  monthView?: string;
  rangeView?: string;
  weekView?: string;
  dayView?: string;
  doctorView?: string;
}

interface CalendarRenderers {
  renderHeaderActions?: () => ReactNode;
  doctorViewEmptyState?: {
    title: string;
    description?: string;
  };
}

export interface BigCalendarProps {
  events: CalendarEvent[];
  users: CalendarUser[];
  doctors?: CalendarDoctor[];
  disableDragDrop?: boolean;
  isInteractive?: boolean;
  view?: CalendarView;
  defaultView?: CalendarView;
  availableViews?: readonly CalendarView[];
  onViewChange?: (view: CalendarView) => void;
  rangeDays?: RangeDays;
  defaultRangeDays?: RangeDays;
  onRangeDaysChange?: (rangeDays: RangeDays) => void;
  selectedDate?: Date;
  defaultSelectedDate?: Date;
  onSelectedDateChange?: (date: Date) => void;
  selectedUserId?: string | 'all';
  defaultSelectedUserId?: string | 'all';
  onSelectedUserIdChange?: (userId: string | 'all') => void;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  visibleHours?: VisibleHours;
  workingHours?: WorkingHours;
  badgeVariant?: BadgeVariant;
  className?: string;
  classNames?: CalendarClassNames;
  renderers?: CalendarRenderers;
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
  showViewSwitcher?: boolean;
  showDateNavigator?: boolean;
  showFullScreenButton?: boolean;
  showCountSection?: boolean;
  countValue?: number;
  countLabel?: string;
  patientsCount?: number;
  highlightedEventIds?: ReadonlySet<CalendarEvent['id']>;
  scrollToCurrentTimeKey?: string | number;
}

export interface BigCalendarPropsHook {
  events: CalendarEvent[];
  users: CalendarUser[];
  doctors?: CalendarDoctor[];
  view?: CalendarView;
  defaultView?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
  rangeDays?: RangeDays;
  defaultRangeDays?: RangeDays;
  onRangeDaysChange?: (rangeDays: RangeDays) => void;
  selectedDate?: Date;
  defaultSelectedDate?: Date;
  onSelectedDateChange?: (date: Date) => void;
  selectedUserId?: string | 'all';
  defaultSelectedUserId?: string | 'all';
  onSelectedUserIdChange?: (userId: string | 'all') => void;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  visibleHours?: VisibleHours;
  workingHours?: WorkingHours;
  badgeVariant?: BadgeVariant;
}

export interface BigCalendarResultHook {
  view: CalendarView;
  setView: (view: CalendarView) => void;
  rangeDays: RangeDays;
  setRangeDays: (rangeDays: RangeDays) => void;
  selectedDate: Date;
  setSelectedDate: (date: Date | undefined) => void;
  selectedUserId: string | 'all';
  setSelectedUserId: (userId: string | 'all') => void;
  filteredEvents: CalendarEvent[];
  users: CalendarUser[];
  doctors: CalendarDoctor[];
  events: CalendarEvent[];
  workingHours: WorkingHours;
  visibleHours: VisibleHours;
  badgeVariant: BadgeVariant;
  weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  timeZone: string;
  setTimeZone: (timeZone: string) => void;
  goToToday: () => void;
  goToPrevious: () => void;
  goToNext: () => void;
}

export interface CalendarEventWithPosition extends CalendarEvent {
  position: number;
}
