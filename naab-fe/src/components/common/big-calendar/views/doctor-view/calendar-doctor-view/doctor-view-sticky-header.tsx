import type { Ref } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent
} from '@/@types/common/big-calendar';
import { TimeZoneSelector } from '@/components/common/big-calendar/header/time-zone-selector';
import { DoctorHeaderRow } from '@/components/common/big-calendar/views/doctor-view/doctor-header-row';

interface DoctorViewStickyHeaderProps {
  headerRef?: Ref<HTMLDivElement>;
  timeColumnWidth: number;
  totalColumnsWidth: number;
  doctors: CalendarDoctor[];
  eventsByDoctorId: Map<string, CalendarEvent[]>;
  columnWidth: number;
  isRtl: boolean;
  timeZone: string;
  onTimeZoneChange: (tz: string) => void;
}

export function DoctorViewStickyHeader(props: DoctorViewStickyHeaderProps) {
  return (
    <div
      ref={props.headerRef}
      className="sticky top-0 z-20 flex border-b border-border/80 bg-background"
    >
      <div
        className="sticky start-0 z-30 h-14 shrink-0 border-e bg-background"
        style={{ width: props.timeColumnWidth }}
      >
        <TimeZoneSelector
          value={props.timeZone}
          onChange={props.onTimeZoneChange}
        />
      </div>
      <DoctorHeaderRow
        doctors={props.doctors}
        eventsByDoctorId={props.eventsByDoctorId}
        columnWidth={props.columnWidth}
        totalWidth={props.totalColumnsWidth}
        isRtl={props.isRtl}
      />
    </div>
  );
}
