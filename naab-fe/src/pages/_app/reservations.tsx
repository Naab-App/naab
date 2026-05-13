import { lazy } from 'react';
import { BigCalendar } from '@/components/common/big-calendar/big-calendar';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { useReservationsCalendar } from '@/hooks/pages/_app/reservations/reservations-calendar';

const loadDeleteVisitDialogModule = () =>
  import('@/components/dialogts/common/delete-visit-dialog');

const LazyDeleteVisitDialog = lazy(() =>
  loadDeleteVisitDialogModule().then((module) => ({
    default: module.DeleteVisitDialog
  }))
);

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
        onPatientArrivalChange={reservations.handlePatientArrivalChange}
        onShowDetails={reservations.handleShowDetails}
        onViewPatientPress={reservations.handleViewPatientPress}
        onPayInvoicePress={reservations.handlePayInvoicePress}
        onEventDrop={reservations.handleEventDrop}
        onEventResize={reservations.handleEventResize}
        onEventDoctorChange={reservations.handleEventDoctorChange}
        onEventsDelete={reservations.handleEventsDelete}
        showViewSwitcher={false}
        showFullScreenButton={true}
        renderers={reservations.calendarRenderers}
        countValue={reservations.visitsInSelectedTimelineCount}
        patientsCount={reservations.patientsCount}
        scrollToCurrentTimeKey={reservations.currentTimeScrollKey}
      />
      <DeferredLazyRender
        isOpen={reservations.deleteVisitDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadDeleteVisitDialogModule}
        warmMountAfterIdle
      >
        <LazyDeleteVisitDialog dialog={reservations.deleteVisitDialog} />
      </DeferredLazyRender>
    </div>
  );
}
