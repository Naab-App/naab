import { useEffect, useMemo, useState } from 'react';
import { DatabaseIcon, TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { DateNavigator } from '@/components/common/big-calendar/header/date-navigator';
import { FullScreenButton } from '@/components/common/big-calendar/header/fullscreen-button';
import { RangeDaysSelect } from '@/components/common/big-calendar/header/range-days-select';
import { ViewSwitcher } from '@/components/common/big-calendar/header/view-switcher';
import { TruncateText } from '@/components/common/truncate-text';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/utils/common/cn';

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
        'relative z-50 flex flex-row items-center justify-between gap-2 md:gap-4 border-b bg-background py-3 px-4 md:py-4 flex-wrap',
        calendar.classNames?.header,
        calendar.isFullScreen && 'px-6'
      )}
    >
      {showCountSection && (
        <div className="hidden md:flex min-w-0 items-center gap-2 md:gap-3 shrink-0 overflow-hidden">
          <div className="bg-background-elevated size-9 md:size-10 flex items-center justify-center rounded-lg shrink-0">
            <DatabaseIcon
              className="size-5 md:size-6 text-text-secondary"
              weight="bold"
            />
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-x-1 overflow-hidden text-sm text-text-tertiary w-[140px]">
            <p className="shrink-0 text-lg md:text-2xl font-semibold text-text-primary tabular-nums">
              {countValue}
            </p>
            <TruncateText
              as="p"
              className="mt-0.5 text-xs md:text-sm hidden sm:block"
            >
              {countLabel}
            </TruncateText>
          </div>
        </div>
      )}
      <div className="flex items-center gap-2 md:gap-3 flex-1 justify-start md:justify-center">
        {calendar.showDateNavigator && <DateNavigator />}
      </div>
      <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
        {hasSelection && (
          <IconButton
            aria-label={t('bigCalendar.deleteSelected')}
            size="equal"
            variant="outline"
            icon={TrashIcon}
            iconProps={{ weight: 'regular', className: 'size-4 md:size-5' }}
            tooltip={t('bigCalendar.deleteSelected')}
            disabled={!canDelete}
            onClick={calendar.deleteSelectedEvents}
            className="text-(--error) hover:bg-error-bg size-9 md:size-10"
          />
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
