import { useEffect, useState } from 'react';

import type { BigCalendarProps } from '@/@types/common/big-calendar';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { CalendarContext } from './calendar-context';
import { CalendarHeader } from './header/calendar-header';
import { CalendarDayView } from './views/day-view/calendar-day-view';
import { CalendarMonthView } from './views/month-view/calendar-month-view';
import { CalendarWeekView } from './views/week-view/calendar-week-view';
import { useBigCalendar } from '@/hooks/common/big-calendar';
import { cn } from '@/utils/common';
import {
  DEFAULT_VISIBLE_HOURS,
  DEFAULT_WORKING_HOURS
} from '@/utils/common/big-calendar';

export function BigCalendar(props: BigCalendarProps) {
  const { t } = useTranslation();
  const [hideEscapeHint, setHideEscapeHint] = useState(true);

  const calendarState = useBigCalendar({
    events: props.events,
    users: props.users,
    view: props.view,
    defaultView: props.defaultView,
    onViewChange: props.onViewChange,
    selectedDate: props.selectedDate,
    defaultSelectedDate: props.defaultSelectedDate,
    onSelectedDateChange: props.onSelectedDateChange,
    selectedUserId: props.selectedUserId,
    defaultSelectedUserId: props.defaultSelectedUserId,
    onSelectedUserIdChange: props.onSelectedUserIdChange,
    weekStartsOn: props.weekStartsOn ?? 0,
    visibleHours: props.visibleHours ?? DEFAULT_VISIBLE_HOURS,
    workingHours: props.workingHours ?? DEFAULT_WORKING_HOURS,
    badgeVariant: props.badgeVariant ?? 'colored'
  });

  const contextValue = {
    ...calendarState,
    onEventPress: props.onEventPress,
    onDatePress: props.onDatePress,
    onTimeSlotPress: props.onTimeSlotPress,
    onFullScreenToggle: props.onFullScreenToggle,
    isFullScreen: props.isFullScreen,
    classNames: props.classNames,
    renderers: props.renderers,
    showUserFilter: props.showUserFilter ?? true,
    showViewSwitcher: props.showViewSwitcher ?? true,
    showTodayButton: props.showTodayButton ?? true,
    showDateNavigator: props.showDateNavigator ?? true,
    showFullScreenButton: props.showFullScreenButton ?? false
  };

  useEffect(() => {
    if (props.isFullScreen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [props.isFullScreen]);

  useEffect(() => {
    if (!props.isFullScreen) return;
    const showTimer = setTimeout(() => setHideEscapeHint(false), 0);
    const hideTimer = setTimeout(() => setHideEscapeHint(true), 3000);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      setHideEscapeHint(true);
    };
  }, [props.isFullScreen]);

  useEffect(() => {
    if (!props.isFullScreen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        props.onFullScreenToggle?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [props.isFullScreen, props.onFullScreenToggle]);

  return (
    <CalendarContext.Provider value={contextValue}>
      <div
        className={cn(
          'overflow-hidden',
          props.isFullScreen &&
            'fixed inset-0 z-50 flex flex-col bg-background',
          props.className,
          props.classNames?.root
        )}
      >
        <CalendarHeader
          entriesLabel={props.entriesLabel}
          entriesIcon={props.entriesIcon}
        />
        <div
          className={cn(
            props.isFullScreen && 'flex-1 overflow-hidden',
            props.classNames?.viewContainer
          )}
        >
          {calendarState.view === 'day' && (
            <CalendarDayView
              singleDayEvents={calendarState.singleDayEvents}
              multiDayEvents={calendarState.multiDayEvents}
            />
          )}
          {calendarState.view === 'month' && (
            <CalendarMonthView
              singleDayEvents={calendarState.singleDayEvents}
              multiDayEvents={calendarState.multiDayEvents}
            />
          )}
          {calendarState.view === 'week' && (
            <CalendarWeekView
              singleDayEvents={calendarState.singleDayEvents}
              multiDayEvents={calendarState.multiDayEvents}
            />
          )}
        </div>
        {props.isFullScreen && (
          <AnimatePresence>
            {!hideEscapeHint && (
              <motion.div
                initial={{ opacity: 1, y: 0 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="absolute bottom-6 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 flex items-center gap-2 rounded-lg bg-foreground/90 px-4 py-2.5 text-sm text-background shadow-lg backdrop-blur-sm"
              >
                <kbd className="rounded bg-background/20 px-1.5 py-0.5 font-mono text-xs">
                  Esc
                </kbd>
                <span>{t('bigCalendar.fullScreen.escapeHint')}</span>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </CalendarContext.Provider>
  );
}
