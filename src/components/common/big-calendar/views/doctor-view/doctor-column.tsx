import type {
  CalendarDoctor,
  CalendarEvent,
  WorkingHours
} from '@/@types/common/big-calendar';
import { Plus } from '@phosphor-icons/react';
import { differenceInMinutes, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';

import { DraggableEventBadge, EventDropIndicator } from '../../dnd';
import { cn } from '@/utils/common';
import { PIXELS_PER_HOUR, isWorkingHour } from '@/utils/common/big-calendar';

interface DoctorColumnProps {
  doctor: CalendarDoctor;
  hours: number[];
  events: CalendarEvent[];
  hasNoAppointments: boolean;
  workingHours: WorkingHours;
  selectedDate: Date;
  columnWidth: number;
  onTimeSlotClick?: (doctorId: string, hour: number, minute: number) => void;
  activeEvent: CalendarEvent | null;
  dragType: 'move' | 'resize' | null;
  snappedDeltaMinutes: number;
  resizingEventId: CalendarEvent['id'] | null;
  resizeDeltaMinutes: number;
  dragOverDoctorId: string | null;
}

function getEventStyle(
  event: CalendarEvent,
  firstHour: number
): React.CSSProperties {
  const start = parseISO(event.startDate);
  const end = parseISO(event.endDate);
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

const PIXELS_PER_MINUTE = PIXELS_PER_HOUR / 60;

export function DoctorColumn(props: DoctorColumnProps) {
  const { t } = useTranslation();
  const firstHour = props.hours[0];
  const isEventOwner = props.activeEvent?.dentistId === props.doctor.id;
  const isDragOverThisColumn = props.dragOverDoctorId === props.doctor.id;
  const isCrossDoctorDrag =
    props.activeEvent &&
    props.dragType === 'move' &&
    isDragOverThisColumn &&
    !isEventOwner;

  const handleTimeSlotClick = (hour: number, minute: number) => {
    props.onTimeSlotClick?.(props.doctor.id, hour, minute);
  };

  return (
    <div
      className="shrink-0 border-e last:border-e-0 relative"
      style={{ width: `${props.columnWidth}px` }}
    >
      {props.hasNoAppointments && (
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
        {props.hasNoAppointments && (
          <div className="pointer-events-none absolute inset-x-0 top-32 z-20 flex justify-center">
            <div className="w-fit rounded-md border border-border-default bg-background-surface px-3 py-1.5 text-xs text-text-secondary shadow-sm">
              {t('bigCalendar.doctorNoAppointmentsToday')}
            </div>
          </div>
        )}
        <div className="relative">
          {props.hours.map((hour, index) => {
            const isOffHours = !isWorkingHour(
              props.selectedDate,
              hour,
              props.workingHours
            );
            return (
              <div
                key={hour}
                className={cn('relative', isOffHours && 'bg-muted/50')}
                style={{ height: `${PIXELS_PER_HOUR}px` }}
              >
                {index !== 0 && (
                  <div className="pointer-events-none absolute inset-x-0 top-0 border-b" />
                )}
                <div
                  className="group absolute inset-x-0 top-0 cursor-pointer transition-colors hover:bg-accent active:bg-accent"
                  style={{ height: `${PIXELS_PER_HOUR / 2}px` }}
                  onClick={() => handleTimeSlotClick(hour, 0)}
                >
                  <div className="flex h-full items-center justify-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-active:opacity-100">
                    <Plus
                      className="size-4 text-muted-foreground"
                      weight="bold"
                    />
                    <span className="hidden sm:inline text-xs font-medium text-muted-foreground">
                      {t('bigCalendar.addAppointment')}
                    </span>
                  </div>
                </div>
                <div
                  className="group absolute inset-x-0 cursor-pointer transition-colors hover:bg-accent active:bg-accent"
                  style={{
                    top: `${PIXELS_PER_HOUR / 2}px`,
                    height: `${PIXELS_PER_HOUR / 2}px`
                  }}
                  onClick={() => handleTimeSlotClick(hour, 30)}
                >
                  <div className="flex h-full items-center justify-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-active:opacity-100">
                    <Plus
                      className="size-4 text-muted-foreground"
                      weight="bold"
                    />
                    <span className="hidden sm:inline text-xs font-medium text-muted-foreground">
                      {t('bigCalendar.addAppointment')}
                    </span>
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-x-0 top-1/2 border-b border-dashed opacity-30" />
              </div>
            );
          })}
          {props.events.map((event) => {
            const isBeingMoved = props.activeEvent?.id === event.id && props.dragType === 'move';
            const isBeingResized = props.resizingEventId === event.id && props.dragType === 'resize';
            const style = getEventStyle(event, firstHour);
            return (
              <div
                key={event.id}
                className="absolute z-10 p-1"
                style={style}
              >
                <DraggableEventBadge
                  event={event}
                  isResizing={isBeingResized}
                  resizeDeltaMinutes={isBeingResized ? props.resizeDeltaMinutes : 0}
                />
                {isBeingMoved && isEventOwner && isDragOverThisColumn && (
                  <EventDropIndicator
                    snappedOffsetY={props.snappedDeltaMinutes * PIXELS_PER_MINUTE}
                    dayOffset={0}
                  />
                )}
              </div>
            );
          })}
          {isCrossDoctorDrag && props.activeEvent && (
            <div
              className="absolute z-10 p-1"
              style={getEventStyle(props.activeEvent, firstHour)}
            >
              <EventDropIndicator
                snappedOffsetY={props.snappedDeltaMinutes * PIXELS_PER_MINUTE}
                dayOffset={0}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
