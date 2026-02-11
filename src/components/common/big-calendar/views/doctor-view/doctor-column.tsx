import { memo, useMemo } from 'react';

import { PlusIcon } from '@phosphor-icons/react';
import type { VirtualItem } from '@tanstack/react-virtual';
import { useTranslation } from 'react-i18next';

import type {
  CalendarDoctor,
  CalendarEvent,
  WorkingHours
} from '@/@types/common/big-calendar';
import { cn } from '@/utils/common';
import {
  calculateOverlapPositions,
  getOverlappingEventStyle,
  PIXELS_PER_HOUR
} from '@/utils/common/big-calendar';

import { DraggableEventBadge, EventDropIndicator } from '../../dnd';

interface DoctorColumnProps {
  doctor: CalendarDoctor;
  hours: number[];
  virtualRows: VirtualItem[];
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
  resizingEventId: CalendarEvent['id'] | null;
  resizeDeltaMinutes: number;
  dragOverDoctorId: string | null;
}

const PIXELS_PER_MINUTE = PIXELS_PER_HOUR / 60;

export const DoctorColumn = memo(function DoctorColumn(
  props: DoctorColumnProps
) {
  const { t } = useTranslation();
  const firstHour = props.hours[0] ?? 0;
  const isEventOwner = props.activeEvent?.dentistId === props.doctor.id;
  const isDragOverThisColumn = props.dragOverDoctorId === props.doctor.id;
  const isCrossDoctorDrag =
    props.activeEvent &&
    props.dragType === 'move' &&
    isDragOverThisColumn &&
    !isEventOwner;

  const overlapPositions = useMemo(
    () => calculateOverlapPositions(props.events),
    [props.events]
  );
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
        {props.virtualRows.map((row) => {
          const hour = props.hours[row.index];
          if (hour === undefined) {
            return null;
          }

          const dayHours = props.workingHours[props.selectedDayIndex];
          const isOffHours =
            !dayHours || hour < dayHours.from || hour >= dayHours.to;

          return (
            <div
              key={row.key}
              className={cn('absolute inset-x-0', isOffHours && 'bg-muted/50')}
              style={{
                height: `${row.size}px`,
                transform: `translateY(${row.start}px)`
              }}
            >
              {row.index !== 0 && (
                <div className="pointer-events-none absolute inset-x-0 top-0 border-b" />
              )}
              <div
                className={cn(
                  'absolute inset-x-0 top-0 transition-colors',
                  canCreateInThisColumn
                    ? 'group cursor-pointer 2xl:hover:bg-accent active:bg-accent'
                    : 'cursor-default'
                )}
                style={{ height: `${PIXELS_PER_HOUR / 2}px` }}
                onClick={
                  canCreateInThisColumn
                    ? () => handleTimeSlotClick(hour, 0)
                    : undefined
                }
              >
                {canCreateInThisColumn && (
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
              <div
                className={cn(
                  'absolute inset-x-0 transition-colors',
                  canCreateInThisColumn
                    ? 'group cursor-pointer 2xl:hover:bg-accent active:bg-accent'
                    : 'cursor-default'
                )}
                style={{
                  top: `${PIXELS_PER_HOUR / 2}px`,
                  height: `${PIXELS_PER_HOUR / 2}px`
                }}
                onClick={
                  canCreateInThisColumn
                    ? () => handleTimeSlotClick(hour, 30)
                    : undefined
                }
              >
                {canCreateInThisColumn && (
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
            />
          </div>
        )}
      </div>
      {props.hasNoVisits && (
        <div className="pointer-events-none absolute inset-0">
          <div className="sticky top-20 z-16 flex justify-center">
            <div className="w-fit rounded-md border border-border-default bg-background-surface px-3 py-1.5 text-xs text-text-secondary shadow-sm">
              {t('bigCalendar.doctorNoVisitsToday')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
