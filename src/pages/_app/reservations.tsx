import { BigCalendar } from '@/components/common/big-calendar/big-calendar';
import { DeleteVisitDialog } from '@/components/dialogts/common/delete-visit-dialog/delete-visit-dialog';
import { useReservationsCalendar } from '@/hooks/pages/_app/reservations/reservations-calendar';

export function ReservationsPage() {
  const reservations = useReservationsCalendar();

  return (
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
        onTimeSlotRangeWithDoctorSelect={
          reservations.handleTimeSlotRangeWithDoctorSelect
        }
        canCreateInDoctorColumn={reservations.canCreateInDoctorColumn}
        onEventPress={reservations.handleEventPress}
        onEventConfirm={reservations.handleEventConfirm}
        onEventAccept={reservations.handleEventAccept}
        onEventReject={reservations.handleEventReject}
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
  );
}
