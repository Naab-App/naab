import { useCallback, useState } from 'react';

import { CaretLeftIcon, ToothIcon } from '@phosphor-icons/react';
import { differenceInHours, format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { CountDown, type CountDownSegment } from '@/components/common';
import { Card, CardContent } from '@/components/ui/card';
import type { TodayAppointment } from '@/hooks/pages/_app/dashboard';
import { cn } from '@/utils/common';

interface AppointmentProps {
  appointment: TodayAppointment;
  onClick: (appointment: TodayAppointment) => void;
}

interface AppointmentComponentProps {
  props: AppointmentProps;
}

export function Appointment(componentProps: AppointmentComponentProps) {
  const props = componentProps.props;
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

  const formattedTime = format(appointment.startTime, 'h:mm', { locale });
  const isPast = appointment.startTime < new Date();
  const treatmentLabel = appointment.treatment || t('dashboard.todayAppointments.defaultTreatment' as never);

  return (
    <Card
      className="group px-4 cursor-pointer bg-background-base hover:bg-background-surface transition-colors"
      onClick={handleClick}
    >
      <CardContent className="flex gap-x-3 items-center">
        <div
          className={cn(
            'relative flex justify-center items-center h-11 w-[73px] transition-all duration-250 rounded-3xl px-4 overflow-hidden',
            isPast
              ? 'bg-muted'
              : 'bg-secondary group-hover:bg-error-bg',
            hasHoursSegment && !isPast && 'group-hover:w-[90px]'
          )}
        >
          <p
            className={cn(
              'absolute transition-all duration-250 font-medium',
              isPast
                ? 'text-muted-foreground translate-y-0'
                : 'translate-y-0 group-hover:-translate-y-7 text-secondary-foreground'
            )}
          >
            {formattedTime}
          </p>
          {!isPast && (
            <CountDown
              targetDate={appointment.startTime}
              className="absolute transition-all duration-250 translate-y-8.5 group-hover:translate-y-0 text-error"
              onDisplaySegmentsChange={handleDisplaySegmentsChange}
            />
          )}
        </div>
        <div className="flex flex-col ms-1 min-w-0 flex-1">
          <p className="text-text-primary text-base truncate">
            {appointment.patientName}
          </p>
          <p className="flex gap-x-1 items-center text-text-tertiary text-sm">
            <ToothIcon className="size-4 shrink-0" />
            <span className="truncate">{treatmentLabel}</span>
          </p>
        </div>
        <div className="ms-auto shrink-0">
          <CaretLeftIcon className="size-5 text-text-tertiary rtl:rotate-180" />
        </div>
      </CardContent>
    </Card>
  );
}
