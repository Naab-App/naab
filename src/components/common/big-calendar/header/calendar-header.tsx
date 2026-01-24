import { DatabaseIcon, Trash } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../calendar-context';
import { DateNavigator } from './date-navigator';
import { FullScreenButton } from './fullscreen-button';
import { RangeDaysSelect } from './range-days-select';
import { ViewSwitcher } from './view-switcher';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common';

export function CalendarHeader() {
  const { t } = useTranslation();
  const calendar = useCalendarContext();
  const hasSelection = calendar.selectedEventIds.size > 0;
  const canDelete = Boolean(calendar.onEventsDelete);

  return (
    <div
      className={cn(
        'flex flex-col gap-3 md:gap-4 border-b p-3 md:p-4 lg:flex-row lg:items-center lg:justify-between',
        calendar.classNames?.header
      )}
    >
      <div className="flex items-center gap-2 md:gap-3">
        <div className="bg-background-elevated p-1.5 md:p-2 rounded-lg">
          <DatabaseIcon
            className="size-4 md:size-5.5 text-text-secondary"
            weight="bold"
          />
        </div>
        <div className="flex items-center gap-x-1 text-sm text-text-tertiary">
          <p className="text-xl md:text-2xl font-semibold text-text-primary">
            {calendar.selectedEventIds.size}
          </p>
          <p className="mt-0.5 text-xs md:text-sm">
            {t('bigCalendar.upcomingAppointments')}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 md:gap-3">
        {calendar.showDateNavigator && <DateNavigator />}
      </div>
      <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:justify-between">
        <div className="flex w-full items-center gap-1.5 flex-wrap">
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
                      className="text-[var(--error)] hover:bg-[var(--error-bg)]"
                    />
                  }
                >
                  <Trash weight="regular" className="size-5" />
                </TooltipTrigger>
                <TooltipContent>
                  {t('bigCalendar.deleteSelected')}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          <div className="hidden sm:block">
            <RangeDaysSelect />
          </div>
          {calendar.showViewSwitcher && <ViewSwitcher />}
          {calendar.showFullScreenButton && <FullScreenButton />}
        </div>
        {calendar.renderers?.renderHeaderActions?.()}
      </div>
    </div>
  );
}
