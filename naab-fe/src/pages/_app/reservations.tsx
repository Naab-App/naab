import { BigCalendar } from '@/components/common/big-calendar/big-calendar';
import { DeleteVisitDialog } from '@/components/dialogts/common/delete-visit-dialog';
import { useReservationsCalendar } from '@/hooks/pages/_app/reservations/reservations-calendar';

const RESERVATIONS_AVAILABLE_VIEWS = ['month', 'doctor'] as const;

export function ReservationsPage() {
  const reservations = useReservationsCalendar();

  return (
    <div className="flex flex-col h-full w-full ">
      <BigCalendar
        events={reservations.events}
        highlightedEventIds={reservations.highlightedEventIds}
        isInteractive={reservations.isActive}
        users={reservations.users}
        doctors={reservations.doctors}
        view={reservations.calendarView}
        availableViews={RESERVATIONS_AVAILABLE_VIEWS}
        onViewChange={reservations.handleCalendarViewChange}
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
        onPatientArrivalChange={reservations.handlePatientArrivalChange}
        onShowDetails={reservations.handleShowDetails}
        onViewPatientPress={reservations.handleViewPatientPress}
        onPayInvoicePress={reservations.handlePayInvoicePress}
        onEventDrop={reservations.handleEventDrop}
        onEventResize={reservations.handleEventResize}
        onEventDoctorChange={reservations.handleEventDoctorChange}
        onEventsDelete={reservations.handleEventsDelete}
        showViewSwitcher={true}
        showFullScreenButton={true}
        renderers={reservations.calendarRenderers}
        countValue={reservations.visitsInSelectedTimelineCount}
        patientsCount={reservations.patientsCount}
        scrollToCurrentTimeKey={reservations.currentTimeScrollKey}
      />
      <DeleteVisitDialog dialog={reservations.deleteVisitDialog} />
    </div>
  );
}
