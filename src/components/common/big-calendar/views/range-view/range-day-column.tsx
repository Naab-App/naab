import { memo, useCallback, useMemo } from 'react';
import type { CalendarEvent, WorkingHours } from '@/@types/common/big-calendar';
import { PlusIcon } from '@phosphor-icons/react';
import { differenceInMinutes, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { DraggableEventBadge } from '@/components/common/big-calendar/dnd/draggable-event-badge';
import {
  CLICK_SLOTS_PER_HOUR,
  CLICK_SLOT_MINUTES,
  MINUTES_PER_SNAP,
  type OverlapPosition,
  calculateOverlapPositions,
  isWorkingHour
} from '@/utils/common/big-calendar';
import { cn } from '@/utils/common/cn';
import { getTimePartsInTimeZone } from '@/utils/common/time-zone';

function getRangeEventStyle(
  event: CalendarEvent,
  firstHour: number,
  lastHour: number,
  position: OverlapPosition,
  timeZone?: string
): {
  top: string;
  height: string;
  left: string;
  width: string;
} {
  const start = parseISO(event.startDate);
  const end = parseISO(event.endDate);
  const duration = differenceInMinutes(end, start);

  const { hour: startHour, minute: startMinute } = timeZone
    ? getTimePartsInTimeZone(start, timeZone)
    : { hour: start.getHours(), minute: start.getMinutes() };
  const startMinutes = startHour * 60 + startMinute;
  const firstHourMinutes = firstHour * 60;
  const visibleRangeMinutes = (lastHour - firstHour) * 60;
  const topMinutes = startMinutes - firstHourMinutes;

  const top = (topMinutes / visibleRangeMinutes) * 100;
  const height = (duration / visibleRangeMinutes) * 100;

  const width = 100 / position.totalColumns;
  const left = position.column * width;

  return {
    top: `${top}%`,
    height: `${height}%`,
    left: `${left}%`,
    width: `${width}%`
  };
}

export { getRangeEventStyle };

interface RangeDayColumnProps {
  day: Date;
  timelineDay: Date;
  hours: number[];
  events: CalendarEvent[];
  workingHours: WorkingHours;
  timeZone?: string;
  firstHour: number;
  lastHour: number;
  patientsCount: number;
  activeEventId: CalendarEvent['id'] | null;
  dragType: 'move' | 'resize' | 'resize-top' | null;
  resizingEventId: CalendarEvent['id'] | null;
  resizeDeltaMinutes: number;
  resizingTopEventId: CalendarEvent['id'] | null;
  resizeTopDeltaMinutes: number;
  disableDragDrop: boolean;
  pixelsPerHour: number;
  onTimeSlotClick: (day: Date, hour: number, minute: number) => void;
}

function areHoursEqual(previous: number[], next: number[]) {
  if (previous === next) return true;
  if (previous.length !== next.length) return false;
  for (let i = 0; i < previous.length; i += 1) {
    if (previous[i] !== next[i]) return false;
  }

  return true;
}

function areRangeDayColumnPropsEqual(
  previous: RangeDayColumnProps,
  next: RangeDayColumnProps
) {
  return (
    previous.day === next.day &&
    previous.timelineDay === next.timelineDay &&
    areHoursEqual(previous.hours, next.hours) &&
    previous.events === next.events &&
    previous.workingHours === next.workingHours &&
    previous.timeZone === next.timeZone &&
    previous.firstHour === next.firstHour &&
    previous.lastHour === next.lastHour &&
    previous.patientsCount === next.patientsCount &&
    (previous.activeEventId ?? null) === (next.activeEventId ?? null) &&
    previous.dragType === next.dragType &&
    previous.resizingEventId === next.resizingEventId &&
    previous.resizeDeltaMinutes === next.resizeDeltaMinutes &&
    previous.resizingTopEventId === next.resizingTopEventId &&
    previous.resizeTopDeltaMinutes === next.resizeTopDeltaMinutes &&
    Boolean(previous.disableDragDrop) === Boolean(next.disableDragDrop) &&
    previous.pixelsPerHour === next.pixelsPerHour &&
    previous.onTimeSlotClick === next.onTimeSlotClick
  );
}

interface RangeTimeSlotGridProps {
  hours: number[];
  timelineDay: Date;
  workingHours: WorkingHours;
  timeZone?: string;
  occupiedSlots: Set<number>;
  canCreate: boolean;
  day: Date;
  pixelsPerHour: number;
  onTimeSlotClick: (day: Date, hour: number, minute: number) => void;
}

const RangeTimeSlotGrid = memo(function RangeTimeSlotGrid(
  props: RangeTimeSlotGridProps
) {
  const { t } = useTranslation();
  const { pixelsPerHour } = props;
  const { canCreate, onTimeSlotClick, day } = props;

  const handleClick = useCallback(
    (hour: number, minute: number) => {
      if (!canCreate) return;
      onTimeSlotClick(day, hour, minute);
    },
    [canCreate, onTimeSlotClick, day]
  );

  return (
    <>
      {props.hours.map((hour, hourIndex) => {
        const isOffHours = !isWorkingHour(
          props.timelineDay,
          hour,
          props.workingHours,
          props.timeZone
        );

        return (
          <div
            key={hour}
            className={cn(
              'absolute inset-x-0 transition-[height,transform] duration-200 ease-out',
              isOffHours && 'bg-muted/50 calendar-off-hours'
            )}
            style={{
              height: `${pixelsPerHour}px`,
              transform: `translateY(${hourIndex * pixelsPerHour}px)`
            }}
          >
            {hourIndex !== 0 && (
              <div className="pointer-events-none absolute inset-x-0 top-0 border-b" />
            )}
            {canCreate &&
              CLICK_SLOT_MINUTES.map((minute) => {
                const slotMinute = hour * 60 + minute;
                if (props.occupiedSlots.has(slotMinute)) return null;

                return (
                  <div
                    key={minute}
                    className="group absolute inset-x-0 cursor-pointer transition-[top,height,background-color] duration-200 ease-out 2xl:hover:bg-accent active:bg-accent"
                    style={{
                      top: `${(minute / 60) * pixelsPerHour}px`,
                      height: `${pixelsPerHour / CLICK_SLOTS_PER_HOUR}px`
                    }}
                    onClick={() => handleClick(hour, minute)}
                  >
                    <div className="hidden h-full items-center justify-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 2xl:flex">
                      <PlusIcon
                        className="size-4 text-muted-foreground"
                        weight="bold"
                      />
                      <span className="hidden sm:inline text-xs font-medium text-muted-foreground">
                        {t('bigCalendar.addVisit')}
                      </span>
                    </div>
                  </div>
                );
              })}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 border-b border-dashed" />
          </div>
        );
      })}
    </>
  );
});

export const RangeDayColumn = memo(function RangeDayColumn(
  props: RangeDayColumnProps
) {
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

  const canCreate = props.patientsCount > 0;

  return (
    <div className="relative h-full">
      <RangeTimeSlotGrid
        hours={props.hours}
        timelineDay={props.timelineDay}
        workingHours={props.workingHours}
        timeZone={props.timeZone}
        occupiedSlots={occupiedSlots}
        canCreate={canCreate}
        day={props.day}
        pixelsPerHour={props.pixelsPerHour}
        onTimeSlotClick={props.onTimeSlotClick}
      />
      {props.events.map((event) => {
        const position = overlapPositions.get(event.id) ?? {
          column: 0,
          totalColumns: 1
        };
        const style = getRangeEventStyle(
          event,
          props.firstHour,
          props.lastHour,
          position,
          props.timeZone
        );
        const isBeingResized =
          props.resizingEventId === event.id && props.dragType === 'resize';
        const isBeingResizedTop =
          props.resizingTopEventId === event.id &&
          props.dragType === 'resize-top';

        return (
          <div
            key={event.id}
            className="absolute z-10 px-0.5 py-1 hover:z-15"
            style={style}
          >
            <DraggableEventBadge
              event={event}
              isResizing={isBeingResized}
              resizeDeltaMinutes={isBeingResized ? props.resizeDeltaMinutes : 0}
              isResizingTop={isBeingResizedTop}
              resizeTopDeltaMinutes={
                isBeingResizedTop ? props.resizeTopDeltaMinutes : 0
              }
              disableDragDrop={props.disableDragDrop}
              activeEventId={props.activeEventId}
            />
          </div>
        );
      })}
    </div>
  );
}, areRangeDayColumnPropsEqual);
