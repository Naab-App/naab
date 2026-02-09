import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useTranslation } from 'react-i18next';

import { BigCalendar } from '@/components/common/big-calendar';
import { NavigateToVisitDialog } from '@/components/common/navigate-to-visit-dialog';
import { TransferVisitDialog } from '@/components/common/transfer-visit-dialog';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useBreakpoint, usePermissions } from '@/hooks/common';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTabVisitHistory } from '@/hooks/pages/_app/patient-detail/tab-visit-history';
import { useDialogsStore } from '@/stores/dialogs';

interface TabVisitHistoryProps {
  patientDetail: PatientDetailHook;
}

export function TabVisitHistory(props: TabVisitHistoryProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const patientDetail = props.patientDetail;
  const patient = patientDetail.patient;
  const patientName = patient
    ? `${patient.firstName} ${patient.lastName}`.trim()
    : undefined;

  const tabVisitHistory = useTabVisitHistory(patientDetail.patientId, patientName);
  const openFn = useDialogsStore((state) => state.open);
  const openNavigateToVisitDialog = (event: CalendarEvent) =>
    openFn('navigateToVisit', event);

  const { hasPermission } = usePermissions();
  const canEditVisit = hasPermission(PERMISSIONS.VISITS_UPDATE);

  return (
    <div className="flex flex-col h-full bg-background-base -mx-4">
      <BigCalendar
        events={tabVisitHistory.events}
        users={tabVisitHistory.users}
        doctors={tabVisitHistory.doctors}
        view={tabVisitHistory.view}
        rangeDays={tabVisitHistory.rangeDays}
        selectedDate={tabVisitHistory.selectedDate}
        onViewChange={tabVisitHistory.setView}
        onRangeDaysChange={tabVisitHistory.setRangeDays}
        onSelectedDateChange={tabVisitHistory.setSelectedDate}
        onEventDrop={tabVisitHistory.handleEventDrop}
        onEventResize={tabVisitHistory.handleEventResize}
        onEventDoctorChange={tabVisitHistory.handleEventDoctorChange}
        onTimeSlotPress={tabVisitHistory.handleTimeSlotPress}
        onTimeSlotWithDoctorPress={tabVisitHistory.handleTimeSlotWithDoctorPress}
        renderers={{
          doctorViewEmptyState: {
            title: t('patientDetail.visitHistory.noVisits', 'No visits for this patient'),
            description: t(
              'patientDetail.visitHistory.noVisitsDescription',
              'Create a visit to see it in the schedule.'
            )
          }
        }}
        onEventPress={
          canEditVisit
            ? (event: CalendarEvent) => {
                if (!event.patientId || !event.visitId) return;
                openNavigateToVisitDialog(event);
              }
            : undefined
        }
        onMarkLate={tabVisitHistory.handleMarkLate}
        onShowDetails={tabVisitHistory.handleShowDetails}
        onViewPatientPress={tabVisitHistory.handleViewPatientPress}
        classNames={{
          header: 'px-4',
          viewContainer: 'flex-1 overflow-hidden'
        }}
        showFullScreenButton
        showCountSection={!isMobile}
        isFullScreen={patientDetail.isFullScreen}
        onFullScreenToggle={patientDetail.toggleFullScreen}
        patientsCount={1}
      />
      <TransferVisitDialog onConfirm={tabVisitHistory.confirmTransfer} />
      <NavigateToVisitDialog />
    </div>
  );
}
