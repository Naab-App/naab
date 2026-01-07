import { AppointmentDetailsDialog } from '@/components/common/appointment-details-dialog';
import { PageLayout } from '@/components/common/page-layout';
import { DoctorScheduleCalendar } from '@/components/pages/_app/reservations';

export function ReservationsPage() {
  return (
    <PageLayout>
      <div className="flex flex-col h-full w-full p-6">
        <DoctorScheduleCalendar />
      </div>
      <AppointmentDetailsDialog />
    </PageLayout>
  );
}
