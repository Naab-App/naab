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
  columnWidth: number;
}

export function DoctorHeaderRow(props: DoctorHeaderRowProps) {
  return (
    <>
      {props.doctors.map((doctor) => {
        const doctorEvents = props.eventsByDoctorId.get(doctor.id);
        const hasNoAppointments = !doctorEvents || doctorEvents.length === 0;

        return (
          <div
            key={doctor.id}
            className={cn(
              'shrink-0 border-e last:border-e-0 h-14 px-3 py-2 border-t-2',
              hasNoAppointments ? 'bg-muted/50' : 'bg-background-surface/50'
            )}
            style={{
              width: `${props.columnWidth}px`,
              borderTopColor: doctor.color
            }}
          >
            <div
              className={cn(
                'flex items-center gap-2',
                hasNoAppointments && 'opacity-50 grayscale'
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
                <TruncateText
                  as="p"
                  className="text-xs text-text-secondary"
                >
                  {doctor.specialty}
                </TruncateText>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
