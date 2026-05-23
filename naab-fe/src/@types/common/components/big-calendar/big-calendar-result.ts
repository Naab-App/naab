import type {
  BadgeVariant,
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  CalendarView,
  RangeDays,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';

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
