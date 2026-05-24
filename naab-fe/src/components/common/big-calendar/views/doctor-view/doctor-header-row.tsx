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

export function DoctorHeaderRow(props: DoctorHeaderRowProps) {
  const columnOffsetMultiplier = props.isRtl ? -1 : 1;
  const labelStyle = {
    maxWidth: `${Math.max(0, props.columnWidth - 64)}px`
  };

  return (
    <div
      className="relative h-14 shrink-0"
      style={{ width: `${props.totalWidth}px` }}
    >
      {props.doctors.map((doctor, doctorIndex) => {
        const hasNoVisits = !props.eventsByDoctorId.get(doctor.id)?.length;

        return (
          <div
            key={doctor.id}
            className={cn(
              'absolute top-0 flex h-14 items-center overflow-hidden px-3 py-2',
              doctorIndex < props.doctors.length - 1 && 'border-e',
              hasNoVisits && 'bg-muted/50',
              !hasNoVisits && doctor.isArchived && 'bg-muted/30',
              !hasNoVisits && !doctor.isArchived && 'bg-background-surface/50'
            )}
            style={{
              width: `${props.columnWidth}px`,
              transform: `translateX(${
                doctorIndex * props.columnWidth * columnOffsetMultiplier
              }px)`
            }}
          >
            <div
              className={cn(
                'flex w-full min-w-0 items-center gap-2 overflow-hidden',
                hasNoVisits && 'opacity-50 grayscale'
              )}
            >
              <UserAvatar
                name={doctor.name}
                imageUrl={doctor.avatar}
                color={doctor.color}
                size="sm"
                className="shrink-0"
              />
              <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden">
                <TruncateText
                  as="p"
                  className="w-fit min-w-0 text-start text-sm font-medium text-text-primary"
                  style={labelStyle}
                >
                  {doctor.name}
                </TruncateText>
                <TruncateText
                  as="p"
                  className="w-fit min-w-0 text-start text-xs text-text-secondary"
                  style={labelStyle}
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
}
