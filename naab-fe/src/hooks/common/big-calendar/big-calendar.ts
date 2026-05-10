import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  BadgeVariant,
  BigCalendarPropsHook,
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  CalendarView,
  RangeDays,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';
import {
  buildCalendarPreferencesUpdate,
  scheduleUserPreferencesUpdate
} from '@/lib/convex/user-preferences-sync';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  DEFAULT_VISIBLE_HOURS,
  DEFAULT_WORKING_HOURS,
  filterEventsByView,
  navigateDate
} from '@/utils/common/big-calendar';
import { getSystemTimeZone } from '@/utils/common/time-zone';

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

export function useBigCalendar(
  props: BigCalendarPropsHook
): BigCalendarResultHook {
  const storedPreferences = useUserPreferencesStore((state) => state.calendar);
  const setStoredView = useUserPreferencesStore(
    (state) => state.setCalendarView
  );
  const setStoredRangeDays = useUserPreferencesStore(
    (state) => state.setCalendarRangeDays
  );
  const setStoredTimeZone = useUserPreferencesStore(
    (state) => state.setCalendarTimeZone
  );

  const {
    events,
    users,
    doctors = [],
    view: controlledView,
    defaultView,
    onViewChange,
    rangeDays: controlledRangeDays,
    defaultRangeDays,
    onRangeDaysChange,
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
  } = props;

  const resolvedDefaultView = defaultView ?? storedPreferences.view;
  const resolvedDefaultRangeDays =
    defaultRangeDays ?? storedPreferences.rangeDays;

  const [internalView, setInternalView] =
    useState<CalendarView>(resolvedDefaultView);
  const [internalRangeDays, setInternalRangeDays] = useState<RangeDays>(
    resolvedDefaultRangeDays
  );
  const [internalSelectedDate, setInternalSelectedDate] = useState<Date>(
    defaultSelectedDate ?? new Date()
  );
  const [internalSelectedUserId, setInternalSelectedUserId] = useState<
    string | 'all'
  >(defaultSelectedUserId);
  const [systemTimeZone, setSystemTimeZone] = useState(getSystemTimeZone);

  const view = controlledView ?? internalView;
  const rangeDays = controlledRangeDays ?? internalRangeDays;
  const selectedDate = controlledSelectedDate ?? internalSelectedDate;
  const selectedUserId = controlledSelectedUserId ?? internalSelectedUserId;
  const timeZone =
    storedPreferences.timeZoneMode === 'manual'
      ? storedPreferences.timeZone
      : systemTimeZone;

  useEffect(() => {
    const syncSystemTimeZone = () => {
      const nextTimeZone = getSystemTimeZone();
      setSystemTimeZone((currentTimeZone) =>
        currentTimeZone === nextTimeZone ? currentTimeZone : nextTimeZone
      );
    };

    syncSystemTimeZone();

    window.addEventListener('focus', syncSystemTimeZone);
    document.addEventListener('visibilitychange', syncSystemTimeZone);

    const intervalId = window.setInterval(syncSystemTimeZone, 60_000);

    return () => {
      window.removeEventListener('focus', syncSystemTimeZone);
      document.removeEventListener('visibilitychange', syncSystemTimeZone);
      window.clearInterval(intervalId);
    };
  }, []);

  const setView = useCallback(
    (newView: CalendarView) => {
      if (controlledView === undefined) {
        setInternalView(newView);
      }
      setStoredView(newView);
      scheduleUserPreferencesUpdate(
        buildCalendarPreferencesUpdate(
          useUserPreferencesStore.getState().calendar
        )
      );
      onViewChange?.(newView);
    },
    [controlledView, onViewChange, setStoredView]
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

  const setRangeDays = useCallback(
    (newRangeDays: RangeDays) => {
      if (controlledRangeDays === undefined) {
        setInternalRangeDays(newRangeDays);
      }
      setStoredRangeDays(newRangeDays);
      scheduleUserPreferencesUpdate(
        buildCalendarPreferencesUpdate(
          useUserPreferencesStore.getState().calendar
        )
      );
      onRangeDaysChange?.(newRangeDays);
    },
    [controlledRangeDays, onRangeDaysChange, setStoredRangeDays]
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

  const setTimeZone = useCallback(
    (nextTimeZone: string) => {
      if (!nextTimeZone) return;
      const currentSystemTimeZone = getSystemTimeZone();
      const nextMode =
        nextTimeZone === currentSystemTimeZone ? 'system' : 'manual';

      setStoredTimeZone(nextTimeZone, nextMode);
      scheduleUserPreferencesUpdate(
        buildCalendarPreferencesUpdate(
          useUserPreferencesStore.getState().calendar
        )
      );
      if (nextMode === 'system') {
        setSystemTimeZone(currentSystemTimeZone);
      }
    },
    [setStoredTimeZone]
  );

  const filteredEvents = useMemo(() => {
    return filterEventsByView(
      events,
      selectedDate,
      selectedUserId,
      view,
      weekStartsOn,
      rangeDays,
      timeZone
    );
  }, [
    events,
    rangeDays,
    selectedDate,
    selectedUserId,
    timeZone,
    view,
    weekStartsOn
  ]);

  const goToToday = useCallback(() => {
    setSelectedDate(new Date());
  }, [setSelectedDate]);

  const goToPrevious = useCallback(() => {
    setSelectedDate(navigateDate(selectedDate, view, 'previous', rangeDays));
  }, [selectedDate, view, rangeDays, setSelectedDate]);

  const goToNext = useCallback(() => {
    setSelectedDate(navigateDate(selectedDate, view, 'next', rangeDays));
  }, [selectedDate, view, rangeDays, setSelectedDate]);

  return {
    view,
    setView,
    rangeDays,
    setRangeDays,
    selectedDate,
    setSelectedDate,
    selectedUserId,
    setSelectedUserId,
    filteredEvents,
    users,
    doctors,
    events,
    workingHours,
    visibleHours,
    badgeVariant,
    weekStartsOn,
    timeZone,
    setTimeZone,
    goToToday,
    goToPrevious,
    goToNext
  };
}
