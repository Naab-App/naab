import { useMemo } from 'react';
import type { CalendarView } from '@/@types/common/big-calendar';
import type { Icon } from '@phosphor-icons/react';
import {
  ListIcon,
  SquaresFourIcon,
  UsersThreeIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { IconButton } from '@/components/ui/icon-button';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { cn } from '@/utils/common/cn';

const VIEW_ICONS: Record<CalendarView, Icon> = {
  range: ListIcon,
  month: SquaresFourIcon,
  doctor: UsersThreeIcon
};

const VIEW_ORDER: CalendarView[] = ['range', 'month', 'doctor'];

export function ViewSwitcher() {
  const { t } = useTranslation();
  const calendar = useCalendarContext();
  const { isMobile } = useBreakpoint();

  const visibleViews = useMemo(() => {
    if (isMobile) {
      return VIEW_ORDER.filter((view) => view !== 'month');
    }

    return VIEW_ORDER;
  }, [isMobile]);

  return (
    <div className="inline-flex first:rounded-e-none last:rounded-s-none [&:not(:first-child):not(:last-child)]:rounded-none xl:gap-1">
      {visibleViews.map((viewOption, index) => {
        const isFirst = index === 0;
        const isLast = index === visibleViews.length - 1;

        let roundedClass = '';
        if (isFirst) roundedClass = 'rounded-e-none xl:rounded-e-lg';
        else if (isLast)
          roundedClass = '-ms-px xl:ms-0 rounded-s-none xl:rounded-s-lg';
        else roundedClass = '-ms-px xl:ms-0 rounded-none xl:rounded-lg';

        const Icon = VIEW_ICONS[viewOption];
        const isSelected = viewOption === calendar.view;
        const viewLabel =
          viewOption === 'range'
            ? t('bigCalendar.viewByDays')
            : viewOption === 'month'
              ? t('bigCalendar.viewByMonth')
              : t('bigCalendar.viewByDoctor');

        return (
          <IconButton
            key={viewOption}
            aria-label={viewLabel}
            size="equal"
            variant="outline"
            icon={Icon}
            iconProps={{
              weight: 'regular',
              className: cn(
                'size-5',
                isSelected ? 'text-secondary-foreground' : 'text-text-secondary'
              )
            }}
            tooltip={viewLabel}
            className={cn(
              'size-9 md:size-10',
              roundedClass,
              'duration-100',
              'xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active',
              isSelected &&
                'bg-primary/10 hover:bg-primary/13 z-10 border-primary/20 xl:border-transparent xl:bg-secondary xl:hover:bg-secondary-hover'
            )}
            onClick={() => calendar.setView(viewOption)}
          />
        );
      })}
    </div>
  );
}
