import type { Doctor } from '@/hooks/pages/_app/reservations';
import { UserAvatar } from '@/components/ui/avatar';
import { cn } from '@/utils/common';

interface DoctorHeaderRowProps {
  doctors: Doctor[];
  doctorsWithoutAppointments: Set<string>;
  columnWidth: number;
}

interface DoctorHeaderRowComponentProps {
  props: DoctorHeaderRowProps;
}

export function DoctorHeaderRow(componentProps: DoctorHeaderRowComponentProps) {
  const props = componentProps.props;

  return (
    <>
      {props.doctors.map((doctor) => {
        const isNoAppointmentsToday = props.doctorsWithoutAppointments.has(doctor.id);

        return (
          <div
            key={doctor.id}
            className={cn(
              'shrink-0 border-e last:border-e-0 h-14 px-3 py-2 bg-background-surface/50',
              isNoAppointmentsToday && 'bg-muted/50'
            )}
            style={{ width: `${props.columnWidth}px` }}
          >
            <div className={cn('flex items-center gap-2', isNoAppointmentsToday && 'opacity-50 grayscale')}>
              <UserAvatar
                name={doctor.name}
                imageUrl={doctor.avatar}
                size="sm"
                style={{ backgroundColor: doctor.color }}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text-primary truncate">
                  {doctor.name}
                </p>
                <p className="text-xs text-text-secondary truncate">
                  {doctor.specialty}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
