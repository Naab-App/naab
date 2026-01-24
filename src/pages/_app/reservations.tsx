import { BigCalendar } from '@/components/common/big-calendar';
import { PageLayout } from '@/components/common/page-layout';
import { TransferAppointmentDialog } from '@/components/common/transfer-appointment-dialog';
import { useReservationsCalendar } from '@/hooks/pages/_app/reservations';

export function ReservationsPage() {
  const reservations = useReservationsCalendar();

  return (
    <PageLayout>
      <div className="flex flex-col h-full w-full p-2 md:p-6">
        <BigCalendar
          events={reservations.events}
          users={reservations.users}
          doctors={reservations.doctors}
          view="doctor"
          selectedDate={reservations.selectedDate}
          onSelectedDateChange={reservations.handleSelectedDateChange}
          visibleHours={reservations.visibleHours}
          workingHours={reservations.workingHours}
          isFullScreen={reservations.isFullScreen}
          onFullScreenToggle={reservations.handleFullScreenToggle}
          onTimeSlotWithDoctorPress={reservations.handleTimeSlotWithDoctorPress}
          onEventPress={reservations.handleEventPress}
          onEventDrop={reservations.handleEventDrop}
          onEventResize={reservations.handleEventResize}
          onEventDoctorChange={reservations.handleEventDoctorChange}
          showViewSwitcher={false}
          showFullScreenButton={true}
        />
      </div>
      <TransferAppointmentDialog onConfirm={reservations.confirmTransfer} />
    </PageLayout>
  );
}
