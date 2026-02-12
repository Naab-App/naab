import type { VirtualItem } from '@tanstack/react-virtual';

import type {
  CalendarDoctor,
  CalendarEvent
} from '@/@types/common/big-calendar';
import { TruncateText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { cn } from '@/utils/common';

interface DoctorHeaderRowProps {
  doctors: CalendarDoctor[];
  eventsByDoctorId: Map<string, CalendarEvent[]>;
  virtualColumns: VirtualItem[];
  totalWidth: number;
  columnsWithHiddenAbove?: Set<string>;
}

export function DoctorHeaderRow(props: DoctorHeaderRowProps) {
  return (
    <div
      className="relative h-14 shrink-0"
      style={{ width: `${props.totalWidth}px` }}
    >
      {props.virtualColumns.map((column) => {
        const doctor = props.doctors[column.index];
        if (!doctor) {
          return null;
        }

        const doctorEvents = props.eventsByDoctorId.get(doctor.id);
        const hasNoVisits = !doctorEvents || doctorEvents.length === 0;
        const isLastColumn = column.index === props.doctors.length - 1;
        const hasHiddenAbove =
          props.columnsWithHiddenAbove?.has(doctor.id) ?? false;

        return (
          <div
            key={doctor.id}
            className={cn(
              'absolute top-0 h-14 border-t-2 px-3 py-2',
              !isLastColumn && 'border-e',
              hasNoVisits ? 'bg-muted/50' : 'bg-background-surface/50'
            )}
            style={{
              width: `${column.size}px`,
              transform: `translateX(${column.start}px)`,
              borderTopColor: doctor.color
            }}
          >
            <div
              className={cn(
                'flex items-center gap-2',
                hasNoVisits && 'opacity-50 grayscale'
              )}
            >
              <UserAvatar
                name={doctor.name}
                imageUrl={doctor.avatar}
                size="sm"
                style={{ backgroundColor: doctor.color }}
              />
              <div className="min-w-0 flex-1">
                <TruncateText
                  as="p"
                  className="text-sm font-medium text-text-primary"
                >
                  {doctor.name}
                </TruncateText>
                <TruncateText as="p" className="text-xs text-text-secondary">
                  {doctor.specialty}
                </TruncateText>
              </div>
            </div>
            <div
              aria-hidden="true"
              className={cn(
                'absolute inset-x-0 bottom-0 h-0.5 transition-opacity duration-200',
                hasHiddenAbove ? 'opacity-70' : 'opacity-0'
              )}
              style={{ backgroundColor: doctor.color }}
            />
          </div>
        );
      })}
    </div>
  );
}
