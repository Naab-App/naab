import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { UsersIcon } from '@phosphor-icons/react';
import { format, isToday } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { cn } from '@/utils/common';
import {
  PIXELS_PER_HOUR,
  getVisibleHours
} from '@/utils/common/big-calendar';

import { useCalendarContext } from '../../calendar-context';
import { CalendarTimeline } from '../../shared/calendar-timeline';
import { DoctorColumn } from './doctor-column';
import { DoctorHeaderRow } from './doctor-header-row';

const TIME_COLUMN_WIDTH = 72;
const MIN_COLUMN_WIDTH = 180;

export function CalendarDoctorView() {
  const { t, i18n } = useTranslation();
  const calendar = useCalendarContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const hasScrolledToNow = useRef(false);
  const [columnWidth, setColumnWidth] = useState(MIN_COLUMN_WIDTH);

  const locale = i18n.language === 'ar' ? ar : enUS;
  const doctors = useMemo(() => calendar.doctors ?? [], [calendar.doctors]);
  const selectedDate = calendar.selectedDate;
  const onTimeSlotWithDoctorPress = calendar.onTimeSlotWithDoctorPress;
  const isTodaySelected = isToday(selectedDate);

  const { hours, earliestEventHour, latestEventHour } = getVisibleHours(
    calendar.visibleHours,
    calendar.filteredEvents
  );

  const eventsByDoctorId = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();
    for (const event of calendar.filteredEvents) {
      const dentistId = event.dentistId;
      if (!dentistId) continue;
      const existing = result.get(dentistId);
      if (existing) {
        existing.push(event);
      } else {
        result.set(dentistId, [event]);
      }
    }
    return result;
  }, [calendar.filteredEvents]);

  const doctorsWithNoAppointments = useMemo(() => {
    const result = new Set<string>();
    for (const doctor of doctors) {
      const events = eventsByDoctorId.get(doctor.id);
      if (!events || events.length === 0) {
        result.add(doctor.id);
      }
    }
    return result;
  }, [doctors, eventsByDoctorId]);

  const handleTimeSlotClick = useCallback(
    (doctorId: string, hour: number, minute: number) => {
      onTimeSlotWithDoctorPress?.(selectedDate, hour, minute, doctorId);
    },
    [onTimeSlotWithDoctorPress, selectedDate]
  );

  useEffect(() => {
    const updateColumnWidth = () => {
      const container = containerRef.current;
      if (!container) return;
      const availableWidth = container.offsetWidth - TIME_COLUMN_WIDTH;
      const calculatedWidth = Math.max(
        MIN_COLUMN_WIDTH,
        Math.floor(availableWidth / Math.max(doctors.length, 1))
      );
      setColumnWidth(calculatedWidth);
    };

    updateColumnWidth();
    const observer = new ResizeObserver(updateColumnWidth);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, [doctors.length]);

  useEffect(() => {
    if (hasScrolledToNow.current || !isTodaySelected) return;
    const scrollArea = scrollAreaRef.current;
    if (!scrollArea) return;

    const viewport = scrollArea.querySelector('[data-slot="scroll-area-viewport"]');
    if (!viewport) return;

    const currentHour = new Date().getHours();
    const targetHour = Math.max(0, currentHour - 1);
    const scrollTop = targetHour * PIXELS_PER_HOUR;

    viewport.scrollTop = scrollTop;
    hasScrolledToNow.current = true;
  }, [isTodaySelected]);

  if (doctors.length === 0) {
    const emptyOverride = calendar.renderers?.doctorViewEmptyState;
    const emptyTitle = emptyOverride?.title ?? t('bigCalendar.noDoctors');
    const emptyDescription =
      emptyOverride !== undefined
        ? emptyOverride.description
        : t('bigCalendar.noDoctorsDescription');

    return (
      <div className="flex h-full items-center justify-center">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon" className="mx-auto">
              <UsersIcon className="size-5" />
            </EmptyMedia>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            {emptyDescription && (
              <EmptyDescription>{emptyDescription}</EmptyDescription>
            )}
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex h-full min-h-0 flex-col overflow-hidden',
        calendar.classNames?.doctorView
      )}
    >
      <div className="flex-1 min-h-0 overflow-hidden">
        <ScrollArea className="h-full" ref={scrollAreaRef}>
          <div className="flex flex-col">
            <div className="flex sticky top-0 z-20 border-b bg-background">
              <div className="shrink-0 h-14 border-e bg-background sticky start-0 z-30 flex items-center justify-center" style={{ width: `${TIME_COLUMN_WIDTH}px` }}>
                <span className="text-xs text-muted-foreground">
                  {format(selectedDate, 'EEE d', { locale })}
                </span>
              </div>
              <div className="flex">
                <DoctorHeaderRow
                  doctors={doctors}
                  eventsByDoctorId={eventsByDoctorId}
                  columnWidth={columnWidth}
                />
              </div>
            </div>
            <div className="relative flex">
              <div
                className="shrink-0 sticky start-0 z-10 bg-background-surface/30 border-e"
                style={{ width: `${TIME_COLUMN_WIDTH}px` }}
              >
                {hours.map((hour, index) => (
                  <div key={hour} className="relative" style={{ height: `${PIXELS_PER_HOUR}px` }}>
                    <div className="absolute -top-2.5 end-2 flex h-5 items-center">
                      {index !== 0 && (
                        <span className="text-xs text-text-secondary">
                          {format(new Date().setHours(hour, 0, 0, 0), 'h a', { locale })}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex relative">
                {doctors.map((doctor) => (
                  <DoctorColumn
                    key={doctor.id}
                    doctor={doctor}
                    hours={hours}
                    events={eventsByDoctorId.get(doctor.id) ?? []}
                    hasNoAppointments={doctorsWithNoAppointments.has(doctor.id)}
                    workingHours={calendar.workingHours}
                    selectedDate={selectedDate}
                    columnWidth={columnWidth}
                    onTimeSlotClick={handleTimeSlotClick}
                  />
                ))}
                {isTodaySelected && (
                  <CalendarTimeline
                    firstVisibleHour={earliestEventHour}
                    lastVisibleHour={latestEventHour}
                  />
                )}
              </div>
            </div>
          </div>
          <ScrollBar orientation="horizontal" />
          <ScrollBar orientation="vertical" />
        </ScrollArea>
      </div>
    </div>
  );
}
