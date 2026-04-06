import { memo, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  BigCalendarProps,
  CalendarEvent
} from '@/@types/common/big-calendar';
import { DatabaseIcon, TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  DateNavigator,
  type DateNavigatorProps
} from '@/components/common/big-calendar/header/date-navigator';
import {
  FullScreenButton,
  type FullScreenButtonProps
} from '@/components/common/big-calendar/header/fullscreen-button';
import {
  RangeDaysSelect,
  type RangeDaysSelectProps
} from '@/components/common/big-calendar/header/range-days-select';
import {
  ViewSwitcher,
  type ViewSwitcherProps
} from '@/components/common/big-calendar/header/view-switcher';
import { TruncateText } from '@/components/common/truncate-text';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/utils/common/cn';

export interface CalendarHeaderProps {
  events: CalendarEvent[];
  selectedEventIds: Set<CalendarEvent['id']>;
  deleteSelectedEvents: () => void;
  onEventsDelete?: BigCalendarProps['onEventsDelete'];
  showCountSection?: boolean;
  countValue?: number;
  countLabel?: string;
  headerClassName?: string;
  isFullScreen?: boolean;
  showDateNavigator: boolean;
  showViewSwitcher: boolean;
  showFullScreenButton: boolean;
  renderHeaderActions?: () => ReactNode;
  dateNavigatorProps: DateNavigatorProps;
  rangeDaysSelectProps: RangeDaysSelectProps;
  viewSwitcherProps: ViewSwitcherProps;
  fullScreenButtonProps: FullScreenButtonProps;
}

export const CalendarHeader = memo(function CalendarHeader(
  props: CalendarHeaderProps
) {
  const { t } = useTranslation();
  const hasSelection = props.selectedEventIds.size > 0;
  const canDelete = Boolean(props.onEventsDelete);
  const showCountSection = props.showCountSection ?? true;
  const [now, setNow] = useState(() => Date.now());
  const upcomingAndOngoingCount = useMemo(
    () =>
      props.events.reduce((count, event) => {
        const endDateTime = Date.parse(event.endDate);
        if (!Number.isFinite(endDateTime)) {
          return count;
        }

        return endDateTime > now ? count + 1 : count;
      }, 0),
    [props.events, now]
  );
  const countValue = props.countValue ?? upcomingAndOngoingCount;
  const countLabel = props.countLabel ?? t('bigCalendar.upcomingVisits');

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
        props.headerClassName,
        props.isFullScreen && 'px-6'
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
        {props.showDateNavigator && (
          <DateNavigator {...props.dateNavigatorProps} />
        )}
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
            onClick={props.deleteSelectedEvents}
            className="text-(--error) hover:bg-error-bg size-9 md:size-10"
          />
        )}
        <div className="hidden sm:block">
          <RangeDaysSelect {...props.rangeDaysSelectProps} />
        </div>
        {props.showViewSwitcher && (
          <ViewSwitcher {...props.viewSwitcherProps} />
        )}
        {props.showFullScreenButton && (
          <FullScreenButton {...props.fullScreenButtonProps} />
        )}
        {props.renderHeaderActions?.()}
      </div>
    </div>
  );
});

CalendarHeader.displayName = 'CalendarHeader';
