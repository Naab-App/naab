import { createContext, useContext } from 'react';

import type { UseBigCalendarReturn } from '@/hooks/common/big-calendar';
import type {
  BigCalendarProps,
  CalendarEvent,
  CalendarView
} from '@/@types/common/big-calendar';

export interface CalendarContextValue extends UseBigCalendarReturn {
  onEventPress?: (event: CalendarEvent) => void;
  onDatePress?: (date: Date) => void;
  onTimeSlotPress?: (date: Date, hour: number, minute: number) => void;
  onFullScreenToggle?: () => void;
  isFullScreen?: boolean;
  classNames?: BigCalendarProps['classNames'];
  renderers?: BigCalendarProps['renderers'];
  showUserFilter: boolean;
  showViewSwitcher: boolean;
  showTodayButton: boolean;
  showDateNavigator: boolean;
  showFullScreenButton: boolean;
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
