import { differenceInMinutes, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';

import type { CalendarEvent, WorkingHours } from '@/@types/common/big-calendar';
import type { Doctor } from '@/hooks/pages/_app/reservations';
import { cn } from '@/utils/common';

import { ScheduleEventBadge } from './schedule-event-badge';

const PIXELS_PER_HOUR = 64;

interface DoctorColumnProps {
  doctor: Doctor;
  hours: number[];
  appointments: CalendarEvent[];
  isAppointmentsLoaded: boolean;
  workingHours: WorkingHours;
  selectedDate: Date;
  onTimeSlotClick: (doctorId: string, hour: number, minute: number) => void;
  onAppointmentClick: (appointment: CalendarEvent) => void;
  columnWidth: number;
}

interface DoctorColumnComponentProps {
  props: DoctorColumnProps;
}

function isWorkingHour(date: Date, hour: number, workingHours: WorkingHours): boolean {
  const dayOfWeek = date.getDay();
  const dayWorkingHours = workingHours[dayOfWeek];
  if (!dayWorkingHours) return false;
  return hour >= dayWorkingHours.from && hour < dayWorkingHours.to;
}

function getAppointmentStyle(
  appointment: CalendarEvent,
  firstHour: number
): React.CSSProperties {
  const start = parseISO(appointment.startDate);
  const end = parseISO(appointment.endDate);
  const duration = differenceInMinutes(end, start);

  const startMinutes = start.getHours() * 60 + start.getMinutes();
  const firstHourMinutes = firstHour * 60;
  const topMinutes = startMinutes - firstHourMinutes;

  const top = (topMinutes / 60) * PIXELS_PER_HOUR;
  const height = (duration / 60) * PIXELS_PER_HOUR;

  return {
    position: 'absolute',
    top: `${top}px`,
    height: `${height}px`,
    left: '4px',
    right: '4px'
  };
}

export function DoctorColumn(componentProps: DoctorColumnComponentProps) {
  const props = componentProps.props;
  const { t } = useTranslation();
  const firstHour = props.hours[0];
  const hasNoAppointmentsToday = props.isAppointmentsLoaded && props.appointments.length === 0;

  return (
    <div
      className="shrink-0 border-e last:border-e-0 relative"
      style={{ width: `${props.columnWidth}px` }}
    >
      {hasNoAppointmentsToday && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: `repeating-linear-gradient(
              -45deg,
              transparent,
              transparent 8px,
              hsl(var(--muted) / 0.3) 8px,
              hsl(var(--muted) / 0.3) 16px
            )`
          }}
        />
      )}
      <div className="relative">
        {hasNoAppointmentsToday && (
          <div className="pointer-events-none sticky top-16 z-20 flex justify-center pt-4">
            <div className="w-fit rounded-md border border-border-default bg-background-surface px-3 py-1.5 text-xs text-text-secondary shadow-sm">
              {t('reservations.doctorNoAppointmentsToday' as never)}
            </div>
          </div>
        )}
        <div className={cn('relative', hasNoAppointmentsToday && '-mt-10')}>
          {props.hours.map((hour, index) => {
            const isDisabled = !isWorkingHour(props.selectedDate, hour, props.workingHours);
            return (
              <div
                key={hour}
                className={cn('relative', isDisabled && 'bg-muted/50')}
                style={{ height: `${PIXELS_PER_HOUR}px` }}
              >
                {index !== 0 && (
                  <div className="pointer-events-none absolute inset-x-0 top-0 border-b" />
                )}
                <div className="pointer-events-none absolute inset-x-0 top-1/2 border-b border-dashed opacity-30" />
              </div>
            );
          })}
          {props.appointments.map((appointment) => (
            <div
              key={appointment.id}
              style={getAppointmentStyle(appointment, firstHour)}
            >
              <ScheduleEventBadge
                props={{
                  event: appointment,
                  onEventClick: props.onAppointmentClick
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
