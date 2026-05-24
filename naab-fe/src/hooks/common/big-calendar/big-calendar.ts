import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  BigCalendarPropsHook,
  BigCalendarResultHook,
  CalendarView,
  RangeDays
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

export type { BigCalendarResultHook } from '@/@types/common/big-calendar';

function persistCalendarPreferences() {
  scheduleUserPreferencesUpdate(
    buildCalendarPreferencesUpdate(useUserPreferencesStore.getState().calendar)
  );
}

function useControlledCalendarSetter<T>(
  controlled: T | undefined,
  setInternal: (value: T) => void,
  setStored?: (value: T) => void,
  persist?: boolean,
  onChange?: (value: T) => void
) {
  return useCallback(
    (value: T) => {
      if (controlled === undefined) setInternal(value);
      setStored?.(value);
      if (persist) persistCalendarPreferences();
      onChange?.(value);
    },
    [controlled, setInternal, setStored, persist, onChange]
  );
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

  const [internalView, setInternalView] = useState<CalendarView>(
    () => props.defaultView ?? storedPreferences.view
  );
  const [internalRangeDays, setInternalRangeDays] = useState<RangeDays>(
    () => props.defaultRangeDays ?? storedPreferences.rangeDays
  );
  const [internalSelectedDate, setInternalSelectedDate] = useState<Date>(
    () => props.defaultSelectedDate ?? new Date()
  );
  const [internalSelectedUserId, setInternalSelectedUserId] = useState<
    string | 'all'
  >(() => props.defaultSelectedUserId ?? 'all');
  const [systemTimeZone, setSystemTimeZone] = useState(getSystemTimeZone);

  const view = props.view ?? internalView;
  const rangeDays = props.rangeDays ?? internalRangeDays;
  const selectedDate = props.selectedDate ?? internalSelectedDate;
  const selectedUserId = props.selectedUserId ?? internalSelectedUserId;
  const weekStartsOn = props.weekStartsOn ?? 0;
  const timeZone =
    storedPreferences.timeZoneMode === 'manual'
      ? storedPreferences.timeZone
      : systemTimeZone;

  useEffect(() => {
    const sync = () => {
      const next = getSystemTimeZone();
      setSystemTimeZone((current) => (current === next ? current : next));
    };

    sync();
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    const intervalId = window.setInterval(sync, 60_000);

    return () => {
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
      window.clearInterval(intervalId);
    };
  }, []);

  const setView = useControlledCalendarSetter(
    props.view,
    setInternalView,
    setStoredView,
    true,
    props.onViewChange
  );
  const setRangeDays = useControlledCalendarSetter(
    props.rangeDays,
    setInternalRangeDays,
    setStoredRangeDays,
    true,
    props.onRangeDaysChange
  );
  const applySelectedDate = useControlledCalendarSetter(
    props.selectedDate,
    setInternalSelectedDate,
    undefined,
    false,
    props.onSelectedDateChange
  );
  const setSelectedDate = useCallback(
    (date: Date | undefined) => {
      if (date) applySelectedDate(date);
    },
    [applySelectedDate]
  );
  const setSelectedUserId = useControlledCalendarSetter(
    props.selectedUserId,
    setInternalSelectedUserId,
    undefined,
    false,
    props.onSelectedUserIdChange
  );

  const setTimeZone = useCallback(
    (nextTimeZone: string) => {
      if (!nextTimeZone) return;
      const systemTz = getSystemTimeZone();
      const mode = nextTimeZone === systemTz ? 'system' : 'manual';

      setStoredTimeZone(nextTimeZone, mode);
      persistCalendarPreferences();
      if (mode === 'system') setSystemTimeZone(systemTz);
    },
    [setStoredTimeZone]
  );

  const filteredEvents = useMemo(
    () =>
      filterEventsByView(
        props.events,
        selectedDate,
        selectedUserId,
        view,
        weekStartsOn,
        rangeDays,
        timeZone
      ),
    [
      props.events,
      rangeDays,
      selectedDate,
      selectedUserId,
      timeZone,
      view,
      weekStartsOn
    ]
  );

  const goToToday = useCallback(
    () => setSelectedDate(new Date()),
    [setSelectedDate]
  );
  const goToPrevious = useCallback(
    () =>
      setSelectedDate(navigateDate(selectedDate, view, 'previous', rangeDays)),
    [selectedDate, view, rangeDays, setSelectedDate]
  );
  const goToNext = useCallback(
    () => setSelectedDate(navigateDate(selectedDate, view, 'next', rangeDays)),
    [selectedDate, view, rangeDays, setSelectedDate]
  );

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
    users: props.users,
    doctors: props.doctors ?? [],
    events: props.events,
    workingHours: props.workingHours ?? DEFAULT_WORKING_HOURS,
    visibleHours: props.visibleHours ?? DEFAULT_VISIBLE_HOURS,
    badgeVariant: props.badgeVariant ?? 'colored',
    weekStartsOn,
    timeZone,
    setTimeZone,
    goToToday,
    goToPrevious,
    goToNext
  };
}
