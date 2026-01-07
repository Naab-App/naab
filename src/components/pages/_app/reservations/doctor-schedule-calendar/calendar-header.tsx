import {
  ArrowsInSimpleIcon,
  ArrowsOutSimpleIcon,
  CaretLeftIcon,
  CaretRightIcon
} from '@phosphor-icons/react';
import { format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common';

interface CalendarHeaderProps {
  appointmentsCount: number;
  selectedDate: Date;
  isToday: boolean;
  onGoToToday: () => void;
  onGoToPrevious: () => void;
  onGoToNext: () => void;
  isFullScreen: boolean;
  onFullScreenToggle: () => void;
}

interface CalendarHeaderComponentProps {
  props: CalendarHeaderProps;
}

export function CalendarHeader(componentProps: CalendarHeaderComponentProps) {
  const props = componentProps.props;
  const { t, i18n } = useTranslation();

  const locale = i18n.language === 'ar' ? ar : enUS;

  return (
    <div className="flex flex-col gap-4 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-x-1 text-sm text-text-tertiary">
          <p className="text-2xl font-semibold text-text-primary">
            {props.appointmentsCount}
          </p>
          <p className="mt-0.5">{t('reservations.title' as never)}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="equal" onClick={props.onGoToNext}>
          <CaretRightIcon className="size-6 text-text-tertiary" />
        </Button>
        <p className="text-lg text-text-primary">
          {format(props.selectedDate, 'EEEE, d MMMM yyyy', { locale })}
        </p>
        <Button variant="ghost" size="equal" onClick={props.onGoToPrevious}>
          <CaretLeftIcon className="size-6 text-text-tertiary" />
        </Button>
      </div>
      <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:justify-between">
        <div className="flex w-full items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={props.onGoToToday}
            disabled={props.isToday}
          >
            {t('reservations.today' as never)}
          </Button>
          <Button
            variant="outline"
            size="equal"
            className={cn(
              props.isFullScreen &&
                'bg-primary/10 hover:bg-primary/15 border-primary/20'
            )}
            onClick={props.onFullScreenToggle}
          >
            {props.isFullScreen ? (
              <ArrowsInSimpleIcon className="size-5 text-secondary-foreground" />
            ) : (
              <ArrowsOutSimpleIcon className="size-5 text-text-secondary" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
