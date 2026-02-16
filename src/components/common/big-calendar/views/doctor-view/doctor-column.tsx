import { memo, useMemo } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  WorkingHours
} from '@/@types/common/big-calendar';
import { PlusIcon } from '@phosphor-icons/react';
import { parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { DraggableEventBadge } from '@/components/common/big-calendar/dnd/draggable-event-badge';
import { EventDropIndicator } from '@/components/common/big-calendar/dnd/event-drop-indicator';
import {
  CLICK_SLOTS_PER_HOUR,
  CLICK_SLOT_MINUTES,
  MINUTES_PER_SNAP,
  PIXELS_PER_HOUR,
  calculateOverlapPositions,
  getOverlappingEventStyle
} from '@/utils/common/big-calendar';
import { cn } from '@/utils/common/cn';
import { getTimePartsInTimeZone } from '@/utils/common/time-zone';

interface DoctorColumnProps {
  doctor: CalendarDoctor;
  hours: number[];
  totalHeight: number;
  events: CalendarEvent[];
  hasNoVisits: boolean;
  workingHours: WorkingHours;
  selectedDayIndex: number;
  columnWidth: number;
  timeZone?: string;
  onTimeSlotClick?: (doctorId: string, hour: number, minute: number) => void;
  canCreateInThisColumn?: boolean;
  activeEvent: CalendarEvent | null;
  dragType: 'move' | 'resize' | null;
  snappedDeltaMinutes: number;
  hasDragConflict?: boolean;
  resizingEventId: CalendarEvent['id'] | null;
  resizeDeltaMinutes: number;
  isDragOverThisColumn: boolean;
}

const PIXELS_PER_MINUTE = PIXELS_PER_HOUR / 60;

function areHoursEqual(previous: number[], next: number[]) {
  if (previous === next) {
    return true;
  }
  if (previous.length !== next.length) {
    return false;
  }
  for (let i = 0; i < previous.length; i += 1) {
    if (previous[i] !== next[i]) {
      return false;
    }
  }

  return true;
}

function areDoctorColumnPropsEqual(
  previous: DoctorColumnProps,
  next: DoctorColumnProps
) {
  return (
    previous.doctor.id === next.doctor.id &&
    areHoursEqual(previous.hours, next.hours) &&
    previous.totalHeight === next.totalHeight &&
    previous.events === next.events &&
    previous.hasNoVisits === next.hasNoVisits &&
    previous.workingHours === next.workingHours &&
    previous.selectedDayIndex === next.selectedDayIndex &&
    previous.columnWidth === next.columnWidth &&
    previous.timeZone === next.timeZone &&
    previous.onTimeSlotClick === next.onTimeSlotClick &&
    previous.canCreateInThisColumn === next.canCreateInThisColumn &&
    previous.activeEvent?.id === next.activeEvent?.id &&
    previous.activeEvent?.dentistId === next.activeEvent?.dentistId &&
    previous.dragType === next.dragType &&
    previous.snappedDeltaMinutes === next.snappedDeltaMinutes &&
    previous.hasDragConflict === next.hasDragConflict &&
    previous.resizingEventId === next.resizingEventId &&
    previous.resizeDeltaMinutes === next.resizeDeltaMinutes &&
    previous.isDragOverThisColumn === next.isDragOverThisColumn
  );
}

export const DoctorColumn = memo(function DoctorColumn(
  props: DoctorColumnProps
) {
  const { t } = useTranslation();
  const firstHour = props.hours[0] ?? 0;
  const isEventOwner = props.activeEvent?.dentistId === props.doctor.id;
  const isDragOverThisColumn = props.isDragOverThisColumn;
  const isCrossDoctorDrag =
    props.activeEvent &&
    props.dragType === 'move' &&
    isDragOverThisColumn &&
    !isEventOwner;

  const overlapPositions = useMemo(
    () => calculateOverlapPositions(props.events),
    [props.events]
  );

  const occupiedSlots = useMemo(() => {
    const occupied = new Set<number>();
    for (const event of props.events) {
      const start = parseISO(event.startDate);
      const end = parseISO(event.endDate);
      const { hour: startHour, minute: startMinute } = props.timeZone
        ? getTimePartsInTimeZone(start, props.timeZone)
        : { hour: start.getHours(), minute: start.getMinutes() };
      const { hour: endHour, minute: endMinute } = props.timeZone
        ? getTimePartsInTimeZone(end, props.timeZone)
        : { hour: end.getHours(), minute: end.getMinutes() };
      const startMinutes = startHour * 60 + startMinute;
      const endMinutes = endHour * 60 + endMinute;
      const firstSlot =
        Math.floor(startMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      for (let m = firstSlot; m < endMinutes; m += MINUTES_PER_SNAP) {
        occupied.add(m);
      }
    }

    return occupied;
  }, [props.events, props.timeZone]);

  const canCreateInThisColumn = Boolean(
    props.onTimeSlotClick && props.canCreateInThisColumn
  );

  const handleTimeSlotClick = (hour: number, minute: number) => {
    if (!canCreateInThisColumn) {
      return;
    }
    props.onTimeSlotClick?.(props.doctor.id, hour, minute);
  };

  return (
    <div
      className="relative h-full border-e last:border-e-0"
      style={{ width: `${props.columnWidth}px` }}
    >
      {props.hasNoVisits && (
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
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
      <div className="relative" style={{ height: `${props.totalHeight}px` }}>
        {props.hours.map((hour, hourIndex) => {
          const dayHours = props.workingHours[props.selectedDayIndex];
          const isOffHours =
            !dayHours || hour < dayHours.from || hour >= dayHours.to;

          return (
            <div
              key={hour}
              className={cn('absolute inset-x-0', isOffHours && 'bg-muted/50')}
              style={{
                height: `${PIXELS_PER_HOUR}px`,
                transform: `translateY(${hourIndex * PIXELS_PER_HOUR}px)`
              }}
            >
              {hourIndex !== 0 && (
                <div className="pointer-events-none absolute inset-x-0 top-0 border-b" />
              )}
              {CLICK_SLOT_MINUTES.map((minute) => {
                const slotMinute = hour * 60 + minute;
                const isOccupied = occupiedSlots.has(slotMinute);
                const isClickable = canCreateInThisColumn && !isOccupied;

                return (
                  <div
                    key={minute}
                    className={cn(
                      'absolute inset-x-0 transition-colors',
                      isClickable
                        ? 'group cursor-pointer 2xl:hover:bg-accent active:bg-accent'
                        : 'cursor-default'
                    )}
                    style={{
                      top: `${(minute / 60) * PIXELS_PER_HOUR}px`,
                      height: `${PIXELS_PER_HOUR / CLICK_SLOTS_PER_HOUR}px`
                    }}
                    onMouseDown={
                      isClickable
                        ? () => handleTimeSlotClick(hour, minute)
                        : undefined
                    }
                  >
                    {isClickable && (
                      <div className="hidden h-full items-center justify-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 2xl:flex">
                        <PlusIcon
                          className="size-4 text-muted-foreground"
                          weight="bold"
                        />
                        <span className="hidden sm:inline text-xs font-medium text-muted-foreground">
                          {t('bigCalendar.addVisit')}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="pointer-events-none absolute inset-x-0 top-1/2 border-b border-dashed opacity-30" />
            </div>
          );
        })}
        {props.events.map((event) => {
          const isBeingMoved =
            props.activeEvent?.id === event.id && props.dragType === 'move';
          const isBeingResized =
            props.resizingEventId === event.id && props.dragType === 'resize';
          const position = overlapPositions.get(event.id) ?? {
            column: 0,
            totalColumns: 1
          };
          const style = getOverlappingEventStyle(
            event,
            firstHour,
            position,
            props.timeZone
          );

          return (
            <div
              key={event.id}
              className="absolute z-[5] px-0.5 py-1 hover:z-[15]"
              style={style}
            >
              <DraggableEventBadge
                event={event}
                isResizing={isBeingResized}
                resizeDeltaMinutes={
                  isBeingResized ? props.resizeDeltaMinutes : 0
                }
              />
              {isBeingMoved && isEventOwner && isDragOverThisColumn && (
                <EventDropIndicator
                  snappedOffsetY={props.snappedDeltaMinutes * PIXELS_PER_MINUTE}
                  dayOffset={0}
                  hasConflict={props.hasDragConflict}
                />
              )}
            </div>
          );
        })}
        {isCrossDoctorDrag && props.activeEvent && (
          <div
            className="absolute z-[5] px-0.5 py-1"
            style={getOverlappingEventStyle(
              props.activeEvent,
              firstHour,
              {
                column: 0,
                totalColumns: 1
              },
              props.timeZone
            )}
          >
            <EventDropIndicator
              snappedOffsetY={props.snappedDeltaMinutes * PIXELS_PER_MINUTE}
              dayOffset={0}
              hasConflict={props.hasDragConflict}
            />
          </div>
        )}
      </div>
    </div>
  );
}, areDoctorColumnPropsEqual);
