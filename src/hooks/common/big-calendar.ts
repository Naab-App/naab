import { useCallback, useMemo, useState } from 'react';

import {
  DEFAULT_VISIBLE_HOURS,
  DEFAULT_WORKING_HOURS,
  filterEventsByView,
  getEventStartDates,
  navigateDate,
  splitEventsByDuration
} from '@/utils/common/big-calendar';

import type {
  BadgeVariant,
  CalendarEvent,
  CalendarUser,
  CalendarView,
  UseBigCalendarOptions,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';

export interface UseBigCalendarReturn {
  view: CalendarView;
  setView: (view: CalendarView) => void;
  selectedDate: Date;
  setSelectedDate: (date: Date | undefined) => void;
  selectedUserId: string | 'all';
  setSelectedUserId: (userId: string | 'all') => void;
  filteredEvents: CalendarEvent[];
  singleDayEvents: CalendarEvent[];
  multiDayEvents: CalendarEvent[];
  eventStartDates: CalendarEvent[];
  users: CalendarUser[];
  events: CalendarEvent[];
  workingHours: WorkingHours;
  visibleHours: VisibleHours;
  badgeVariant: BadgeVariant;
  weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  goToToday: () => void;
  goToPrevious: () => void;
  goToNext: () => void;
}

export function useBigCalendar(
  options: UseBigCalendarOptions
): UseBigCalendarReturn {
  const {
    events,
    users,
    view: controlledView,
    defaultView = 'month',
    onViewChange,
    selectedDate: controlledSelectedDate,
    defaultSelectedDate,
    onSelectedDateChange,
    selectedUserId: controlledSelectedUserId,
    defaultSelectedUserId = 'all',
    onSelectedUserIdChange,
    weekStartsOn = 0,
    visibleHours = DEFAULT_VISIBLE_HOURS,
    workingHours = DEFAULT_WORKING_HOURS,
    badgeVariant = 'colored'
  } = options;

  const [internalView, setInternalView] = useState<CalendarView>(defaultView);
  const [internalSelectedDate, setInternalSelectedDate] = useState<Date>(
    defaultSelectedDate ?? new Date()
  );
  const [internalSelectedUserId, setInternalSelectedUserId] = useState<
    string | 'all'
  >(defaultSelectedUserId);

  const view = controlledView ?? internalView;
  const selectedDate = controlledSelectedDate ?? internalSelectedDate;
  const selectedUserId = controlledSelectedUserId ?? internalSelectedUserId;

  const setView = useCallback(
    (newView: CalendarView) => {
      if (controlledView === undefined) {
        setInternalView(newView);
      }
      onViewChange?.(newView);
    },
    [controlledView, onViewChange]
  );

  const setSelectedDate = useCallback(
    (date: Date | undefined) => {
      if (!date) return;
      if (controlledSelectedDate === undefined) {
        setInternalSelectedDate(date);
      }
      onSelectedDateChange?.(date);
    },
    [controlledSelectedDate, onSelectedDateChange]
  );

  const setSelectedUserId = useCallback(
    (userId: string | 'all') => {
      if (controlledSelectedUserId === undefined) {
        setInternalSelectedUserId(userId);
      }
      onSelectedUserIdChange?.(userId);
    },
    [controlledSelectedUserId, onSelectedUserIdChange]
  );

  const filteredEvents = useMemo(() => {
    return filterEventsByView(
      events,
      selectedDate,
      selectedUserId,
      view,
      weekStartsOn
    );
  }, [events, selectedDate, selectedUserId, view, weekStartsOn]);

  const { singleDayEvents, multiDayEvents } = useMemo(() => {
    return splitEventsByDuration(filteredEvents);
  }, [filteredEvents]);

  const eventStartDates = useMemo(() => {
    return getEventStartDates(filteredEvents);
  }, [filteredEvents]);

  const goToToday = useCallback(() => {
    setSelectedDate(new Date());
  }, [setSelectedDate]);

  const goToPrevious = useCallback(() => {
    setSelectedDate(navigateDate(selectedDate, view, 'previous'));
  }, [selectedDate, view, setSelectedDate]);

  const goToNext = useCallback(() => {
    setSelectedDate(navigateDate(selectedDate, view, 'next'));
  }, [selectedDate, view, setSelectedDate]);

  return {
    view,
    setView,
    selectedDate,
    setSelectedDate,
    selectedUserId,
    setSelectedUserId,
    filteredEvents,
    singleDayEvents,
    multiDayEvents,
    eventStartDates,
    users,
    events,
    workingHours,
    visibleHours,
    badgeVariant,
    weekStartsOn,
    goToToday,
    goToPrevious,
    goToNext
  };
}

