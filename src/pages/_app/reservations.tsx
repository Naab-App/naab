import { BigCalendar } from '@/components/common/big-calendar';
import { DeleteVisitDialog } from '@/components/common/delete-visit-dialog';
import { PageLayout } from '@/components/common/page-layout';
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
          canCreateInDoctorColumn={reservations.canCreateInDoctorColumn}
          onEventPress={reservations.handleEventPress}
          onEventConfirm={reservations.handleEventConfirm}
          onEventStatusToggle={reservations.handleEventStatusToggle}
          onShowDetails={reservations.handleShowDetails}
          onViewPatientPress={reservations.handleViewPatientPress}
          onPayInvoicePress={reservations.handlePayInvoicePress}
          onEventDrop={reservations.handleEventDrop}
          onEventResize={reservations.handleEventResize}
          onEventDoctorChange={reservations.handleEventDoctorChange}
          onEventsDelete={reservations.handleEventsDelete}
          showViewSwitcher={false}
          showFullScreenButton={true}
          countValue={reservations.visibleDentistsCount}
          countLabel={reservations.countLabel}
          patientsCount={reservations.patientsCount}
        />
        <DeleteVisitDialog dialog={reservations.deleteVisitDialog} />
      </div>
    </PageLayout>
  );
}
