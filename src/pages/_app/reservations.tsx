import { BigCalendar } from '@/components/common/big-calendar';
import { NavigateToAppointmentDialog } from '@/components/common/navigate-to-appointment-dialog';
import { PageLayout } from '@/components/common/page-layout';
import { TransferAppointmentDialog } from '@/components/common/transfer-appointment-dialog';
import { useReservationsCalendar } from '@/hooks/pages/_app/reservations';

export function ReservationsPage() {
  const reservations = useReservationsCalendar();

  return (
    <PageLayout>
      <div className="flex flex-col h-full w-full ">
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
          onEventConfirm={reservations.handleEventConfirm}
          onMarkLate={reservations.handleMarkLate}
          onShowDetails={reservations.handleShowDetails}
          onViewPatientPress={reservations.handleViewPatientPress}
          onEventDrop={reservations.handleEventDrop}
          onEventResize={reservations.handleEventResize}
          onEventDoctorChange={reservations.handleEventDoctorChange}
          showViewSwitcher={false}
          showFullScreenButton={true}
          patientsCount={reservations.patientsCount}
        />
      </div>
      <TransferAppointmentDialog onConfirm={reservations.confirmTransfer} />
      <NavigateToAppointmentDialog />
    </PageLayout>
  );
}
