import { useCallback, useState } from 'react';

import { CaretRightIcon, UserIcon } from '@phosphor-icons/react';
import { differenceInHours, format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { CountDown, type CountDownSegment, TruncateText } from '@/components/common';
import { Card, CardContent } from '@/components/ui/card';
import type { TodayAppointment } from '@/hooks/pages/_app/dashboard';
import { cn } from '@/utils/common';

interface AppointmentProps {
  appointment: TodayAppointment;
  onClick: (appointment: TodayAppointment) => void;
}

export function Appointment(props: AppointmentProps) {
  const { i18n, t } = useTranslation();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const appointment = props.appointment;

  const [hasHoursSegment, setHasHoursSegment] = useState(
    () => differenceInHours(appointment.startTime, new Date()) > 0
  );

  const handleDisplaySegmentsChange = useCallback(
    (segments: CountDownSegment[]) => {
      const nextHasHours = segments.some(
        (segment) => segment.label === 'Hours'
      );
      setHasHoursSegment((prev) =>
        prev === nextHasHours ? prev : nextHasHours
      );
    },
    []
  );

  const handleClick = () => {
    props.onClick(appointment);
  };

  const formattedTime = format(appointment.startTime, 'h:mm a', { locale });
  const isPast = appointment.startTime < new Date();
  const dentistLabel =
    appointment.dentistName ||
    t('dashboard.todayAppointments.unknownDentist' as never);

  return (
    <Card
      className="group px-2 md:px-4 py-1.5 md:py-2.5 cursor-pointer bg-background-base hover:bg-background-surface transition-colors"
      onClick={handleClick}
    >
      <CardContent className="flex gap-x-1.5 md:gap-x-3 items-center p-0">
        <div
          className={cn(
            'relative flex justify-center items-center h-7 md:h-11 w-[55px] md:w-[73px] transition-all duration-250 rounded-3xl px-2 md:px-4 overflow-hidden',
            isPast ? 'bg-muted' : 'bg-secondary group-hover:bg-error-bg',
            hasHoursSegment && !isPast && 'group-hover:w-[90px]'
          )}
        >
          <p
            className={cn(
              'absolute transition-all duration-250 font-medium text-[10px] md:text-base',
              isPast
                ? 'text-muted-foreground translate-y-0'
                : 'translate-y-0 group-hover:-translate-y-8 text-secondary-foreground'
            )}
          >
            {formattedTime}
          </p>
          {!isPast && (
            <CountDown
              targetDate={appointment.startTime}
              className="absolute transition-all duration-250 translate-y-8.5 group-hover:translate-y-0 text-error text-[10px] md:text-sm"
              onDisplaySegmentsChange={handleDisplaySegmentsChange}
            />
          )}
        </div>
        <div className="flex flex-col ms-0.5 md:ms-1 min-w-0 flex-1">
          <TruncateText
            as="p"
            className="text-text-primary text-xs md:text-base"
          >
            {appointment.patientName}
          </TruncateText>
          <p className="flex gap-x-1 items-center text-text-tertiary text-[10px] md:text-sm">
            <UserIcon className="size-3 md:size-4 shrink-0" />
            <TruncateText>{dentistLabel}</TruncateText>
          </p>
        </div>
        <div className="ms-auto shrink-0">
          <CaretRightIcon className="size-3.5 md:size-5 text-text-tertiary rtl:rotate-180" />
        </div>
      </CardContent>
    </Card>
  );
}
