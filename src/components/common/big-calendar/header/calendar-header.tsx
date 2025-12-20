import type { Icon } from '@phosphor-icons/react';

import { useCalendarContext } from '../calendar-context';
import { DateNavigator } from './date-navigator';
import { FullScreenButton } from './fullscreen-button';
import { ViewSwitcher } from './view-switcher';
import { cn } from '@/utils/common';

interface CalendarHeaderProps {
  entriesLabel: string;
  entriesIcon: Icon;
}

export function CalendarHeader(_props: CalendarHeaderProps) {
  const calendar = useCalendarContext();

  return (
    <div
      className={cn(
        'flex flex-col gap-4 border-b p-4 lg:flex-row lg:items-center lg:justify-between',
        calendar.classNames?.header
      )}
    >
      <div className="flex items-center gap-3">
        {calendar.showDateNavigator && <DateNavigator />}
      </div>
      <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:justify-between">
        <div className="flex w-full items-center gap-1.5">
          {calendar.showFullScreenButton && <FullScreenButton />}
          {calendar.showViewSwitcher && <ViewSwitcher />}
        </div>
        {calendar.renderers?.renderHeaderActions?.()}
      </div>
    </div>
  );
}
