import { format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import type { ScheduleAppointment } from '@/hooks/pages/_app/schedule';
import { AppointmentCard } from '@/pages/_app/schedule/components/appointment-card';
import { SwipeableCardStack } from '@/pages/_app/schedule/components/swipeable-card-stack';
import { cn } from '@/utils/common';

interface TimelineDateGroupProps {
  date: Date;
  appointments: ScheduleAppointment[];
  isLast: boolean;
}

export function TimelineDateGroup(props: TimelineDateGroupProps) {
  const { i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? ar : enUS;

  const month = format(props.date, 'MMM', { locale });
  const day = format(props.date, 'd', { locale });
  const monthLabel = i18n.language === 'ar' ? month : month.toUpperCase();

  return (
    <div className={cn('relative', !props.isLast && 'pb-5')}>
      {!props.isLast && (
        <div className="absolute start-5 top-0 bottom-0 w-1 bg-primary/25 -translate-x-1/2 rtl:translate-x-1/2 pointer-events-none" />
      )}

      <div className="flex items-start gap-3">
        <div className="relative z-10 w-10 h-10 rounded-lg bg-primary text-primary-foreground flex flex-col items-center justify-center leading-none shadow-xs">
          <span className="text-[10px] font-semibold tracking-wide">
            {monthLabel}
          </span>
          <span className="text-base font-bold -mt-0.5">{day}</span>
        </div>

        <div className="flex-1 min-w-0">
          {props.appointments.length > 1 ? (
            <SwipeableCardStack appointments={props.appointments} />
          ) : (
            <AppointmentCard appointment={props.appointments[0]} />
          )}
        </div>
      </div>
    </div>
  );
}
