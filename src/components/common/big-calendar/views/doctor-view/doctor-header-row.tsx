import { memo } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent
} from '@/@types/common/big-calendar';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { cn } from '@/utils/common/cn';

interface DoctorHeaderRowProps {
  doctors: CalendarDoctor[];
  eventsByDoctorId: Map<string, CalendarEvent[]>;
  columnWidth: number;
  totalWidth: number;
  isRtl?: boolean;
}

export const DoctorHeaderRow = memo(function DoctorHeaderRow(
  props: DoctorHeaderRowProps
) {
  return (
    <div
      className="relative h-14 shrink-0"
      style={{ width: `${props.totalWidth}px` }}
    >
      {props.doctors.map((doctor, doctorIndex) => {
        const doctorEvents = props.eventsByDoctorId.get(doctor.id);
        const hasNoVisits = !doctorEvents || doctorEvents.length === 0;
        const isArchived = doctor.isArchived === true;
        const isLastColumn = doctorIndex === props.doctors.length - 1;
        const offsetMultiplier = props.isRtl ? -1 : 1;
        const columnOffset = doctorIndex * props.columnWidth * offsetMultiplier;

        return (
          <div
            key={doctor.id}
            className={cn(
              'absolute flex items-center top-0 h-14 px-3 py-2',
              !isLastColumn && 'border-e',
              hasNoVisits
                ? 'bg-muted/50'
                : isArchived
                  ? 'bg-muted/30'
                  : 'bg-background-surface/50'
            )}
            style={{
              width: `${props.columnWidth}px`,
              transform: `translateX(${columnOffset}px)`
            }}
          >
            <div
              className={cn(
                'flex min-w-0 items-center gap-2 overflow-hidden',
                hasNoVisits && 'opacity-50 grayscale'
              )}
            >
              <UserAvatar
                name={doctor.name}
                imageUrl={doctor.avatar}
                size="sm"
                className="shrink-0"
                style={{ backgroundColor: doctor.color }}
              />
              <div className="min-w-0 flex-1 overflow-hidden">
                <TruncateText
                  as="p"
                  className="min-w-0 text-sm font-medium text-text-primary"
                >
                  {doctor.name}
                </TruncateText>
                <TruncateText
                  as="p"
                  className="min-w-0 text-xs text-text-secondary"
                >
                  {doctor.specialty}
                </TruncateText>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
});
