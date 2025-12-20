import type { ReactNode } from 'react';

import type { Icon } from '@phosphor-icons/react';

export type CalendarView = 'day' | 'week' | 'month';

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

export interface CalendarEvent {
  id: number | string;
  startDate: string;
  endDate: string;
  title: string;
  color: EventColor;
  description: string;
  user: CalendarUser;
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

export interface CalendarClassNames {
  root?: string;
  header?: string;
  headerNavigation?: string;
  headerViewSwitcher?: string;
  headerUserSelect?: string;
  viewContainer?: string;
  monthView?: string;
  weekView?: string;
  dayView?: string;
  eventBadge?: string;
  eventBlock?: string;
  dayCell?: string;
  todayCell?: string;
}

export interface CalendarRenderers {
  renderEventBadge?: (props: {
    event: CalendarEvent;
    view: CalendarView;
  }) => ReactNode;
  renderDayCell?: (props: {
    date: Date;
    events: CalendarEvent[];
    isToday: boolean;
    isCurrentMonth: boolean;
  }) => ReactNode;
  renderHeaderActions?: () => ReactNode;
}

export interface BigCalendarProps {
  entriesLabel: string;
  entriesIcon: Icon;
  events: CalendarEvent[];
  users: CalendarUser[];
  view?: CalendarView;
  defaultView?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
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
  onDatePress?: (date: Date) => void;
  onTimeSlotPress?: (date: Date, hour: number, minute: number) => void;
  onFullScreenToggle?: () => void;
  isFullScreen?: boolean;
  showUserFilter?: boolean;
  showViewSwitcher?: boolean;
  showTodayButton?: boolean;
  showDateNavigator?: boolean;
  showFullScreenButton?: boolean;
}

export interface UseBigCalendarOptions {
  events: CalendarEvent[];
  users: CalendarUser[];
  view?: CalendarView;
  defaultView?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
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

export interface ProcessedEvent extends CalendarEvent {
  adjustedStart: Date;
  adjustedEnd: Date;
  startIndex: number;
  endIndex: number;
}

export interface MonthEventWithPosition extends CalendarEvent {
  position: number;
  isMultiDay: boolean;
}
