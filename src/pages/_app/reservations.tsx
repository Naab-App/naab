import { BigCalendar } from '@/components/common/big-calendar';
import { NavigateToVisitDialog } from '@/components/common/navigate-to-visit-dialog';
import { PageLayout } from '@/components/common/page-layout';
import { TransferVisitDialog } from '@/components/common/transfer-visit-dialog';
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
      <TransferVisitDialog onConfirm={reservations.confirmTransfer} />
      <NavigateToVisitDialog />
    </PageLayout>
  );
}
