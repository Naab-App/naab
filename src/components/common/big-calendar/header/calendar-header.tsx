import { useEffect, useMemo, useState } from 'react';

import { DatabaseIcon, TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common';

import { useCalendarContext } from '../calendar-context';
import { DateNavigator } from './date-navigator';
import { FullScreenButton } from './fullscreen-button';
import { RangeDaysSelect } from './range-days-select';
import { TimeZoneSelector } from './time-zone-selector';
import { ViewSwitcher } from './view-switcher';

export function CalendarHeader() {
  const { t } = useTranslation();
  const calendar = useCalendarContext();
  const hasSelection = calendar.selectedEventIds.size > 0;
  const canDelete = Boolean(calendar.onEventsDelete);
  const showCountSection = calendar.showCountSection ?? true;
  const [now, setNow] = useState(() => Date.now());
  const upcomingAndOngoingCount = useMemo(
    () =>
      calendar.events.reduce((count, event) => {
        const endDateTime = Date.parse(event.endDate);
        if (!Number.isFinite(endDateTime)) {
          return count;
        }
        return endDateTime > now ? count + 1 : count;
      }, 0),
    [calendar.events, now]
  );
  const countValue = calendar.countValue ?? upcomingAndOngoingCount;
  const countLabel = calendar.countLabel ?? t('bigCalendar.upcomingVisits');

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 30000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <div
      className={cn(
        'flex flex-row items-center justify-between gap-2 md:gap-4 border-b py-3 px-4 md:py-4 flex-wrap',
        calendar.classNames?.header,
        calendar.isFullScreen && 'px-6'
      )}
    >
      {showCountSection && (
        <div className="hidden md:flex items-center gap-2 md:gap-3 shrink-0">
          <div className="bg-background-elevated size-9 md:size-10 flex items-center justify-center rounded-lg shrink-0">
            <DatabaseIcon
              className="size-5 md:size-6 text-text-secondary"
              weight="bold"
            />
          </div>
          <div className="flex items-center gap-x-1 text-sm text-text-tertiary">
            <p className="text-lg md:text-2xl font-semibold text-text-primary">
              {countValue}
            </p>
            <p className="mt-0.5 text-xs md:text-sm hidden sm:block">
              {countLabel}
            </p>
          </div>
        </div>
      )}
      <div className="flex items-center gap-2 md:gap-3 flex-1 justify-center">
        {calendar.showDateNavigator && <DateNavigator />}
      </div>
      <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
        {hasSelection && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    aria-label={t('bigCalendar.deleteSelected')}
                    size="equal"
                    variant="outline"
                    disabled={!canDelete}
                    onClick={calendar.deleteSelectedEvents}
                    className="text-(--error) hover:bg-error-bg size-9 md:size-10"
                  />
                }
              >
                <TrashIcon weight="regular" className="size-4 md:size-5" />
              </TooltipTrigger>
              <TooltipContent>{t('bigCalendar.deleteSelected')}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        <div className="hidden sm:block">
          <RangeDaysSelect />
        </div>
        <TimeZoneSelector
          value={calendar.timeZone}
          onChange={calendar.setTimeZone}
        />
        {calendar.showViewSwitcher && <ViewSwitcher />}
        {calendar.showFullScreenButton && <FullScreenButton />}
        {calendar.renderers?.renderHeaderActions?.()}
      </div>
    </div>
  );
}
