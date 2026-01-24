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
  const showCountSection = calendar.showCountSection ?? true;

  return (
    <div
      className={cn(
        'flex flex-row items-center justify-between gap-2 md:gap-4 border-b py-2 px-4 md:py-4 flex-wrap',
        calendar.classNames?.header
      )}
    >
      {/* Left: Count */}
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
              {calendar.selectedEventIds.size}
            </p>
            <p className="mt-0.5 text-xs md:text-sm hidden sm:block">
              {t('bigCalendar.upcomingAppointments')}
            </p>
          </div>
        </div>
      )}
      {/* Center: Date Navigator */}
      <div className="flex items-center gap-2 md:gap-3 flex-1 justify-center">
        {calendar.showDateNavigator && <DateNavigator />}
      </div>
      {/* Right: Actions and buttons */}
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
                <Trash weight="regular" className="size-4 md:size-5" />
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
        {calendar.renderers?.renderHeaderActions?.()}
      </div>
    </div>
  );
}
