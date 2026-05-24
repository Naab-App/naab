import type { CalendarView } from '@/@types/common/big-calendar';
import type { Icon } from '@phosphor-icons/react';
import {
  ListIcon,
  SquaresFourIcon,
  UsersThreeIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import type { BigCalendarResultHook } from '@/hooks/common/big-calendar';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { cn } from '@/utils/common/cn';

const VIEW_ICONS: Record<CalendarView, Icon> = {
  range: ListIcon,
  month: SquaresFourIcon,
  doctor: UsersThreeIcon
};

const VIEW_LABEL_KEYS = {
  range: 'bigCalendar.viewByDays',
  month: 'bigCalendar.viewByMonth',
  doctor: 'bigCalendar.viewByDoctor'
} as const satisfies Record<CalendarView, string>;

const VIEW_ORDER: readonly CalendarView[] = ['range', 'month', 'doctor'];

export interface ViewSwitcherProps {
  view: BigCalendarResultHook['view'];
  setView: BigCalendarResultHook['setView'];
  availableViews?: readonly CalendarView[];
}

export function ViewSwitcher(props: ViewSwitcherProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const allowed = props.availableViews ?? VIEW_ORDER;
  const visibleViews = (isMobile
    ? VIEW_ORDER.filter((view) => view !== 'month')
    : VIEW_ORDER
  ).filter((view) => allowed.includes(view));

  if (visibleViews.length <= 1) {
    return null;
  }

  return (
    <div className="inline-flex xl:gap-1">
      {visibleViews.map((viewOption, index) => {
        const isFirst = index === 0;
        const isLast = index === visibleViews.length - 1;
        const ViewIcon = VIEW_ICONS[viewOption];
        const isSelected = viewOption === props.view;

        return (
          <IconButton
            key={viewOption}
            size="equal"
            variant="outline"
            icon={ViewIcon}
            iconProps={{
              weight: 'regular',
              className: cn(
                'size-5',
                isSelected ? 'text-secondary-foreground' : 'text-text-secondary'
              )
            }}
            tooltip={t(VIEW_LABEL_KEYS[viewOption])}
            className={cn(
              'size-10 duration-100',
              isFirst && 'rounded-e-none xl:rounded-e-lg',
              !isFirst && !isLast && '-ms-px xl:ms-0 rounded-none xl:rounded-lg',
              isLast && '-ms-px xl:ms-0 rounded-s-none xl:rounded-s-lg',
              'xl:border-transparent xl:bg-transparent xl:hover:bg-secondary xl:active:bg-secondary-active',
              isSelected &&
                'bg-primary/10 hover:bg-primary/13 z-10 border-primary/20 xl:border-transparent xl:bg-secondary xl:hover:bg-secondary-hover'
            )}
            onClick={() => props.setView(viewOption)}
          />
        );
      })}
    </div>
  );
}
