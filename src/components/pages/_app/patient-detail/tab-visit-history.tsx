import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BigCalendar } from '@/components/common/big-calendar/big-calendar';
import { DeleteVisitDialog } from '@/components/dialogts/common/delete-visit-dialog/delete-visit-dialog';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { usePermissions } from '@/hooks/common/use-permissions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTabVisitHistory } from '@/hooks/pages/_app/patient-detail/tab-visit-history';

interface TabVisitHistoryProps {
  patientDetail: PatientDetailHook;
}

const VISIT_HISTORY_CALENDAR_CLASS_NAMES = {
  header: 'px-4',
  viewContainer: 'flex-1 overflow-hidden'
} as const;

export function TabVisitHistory(props: TabVisitHistoryProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const patientDetail = props.patientDetail;
  const patient = patientDetail.patient;
  const patientName = patient?.fullName;

  const tabVisitHistory = useTabVisitHistory(
    patientDetail.patientId,
    patientName
  );

  const { hasAnyPermission } = usePermissions();
  const canEditVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_UPDATE,
    PERMISSIONS.OTHER_VISITS_UPDATE
  ]);
  const visitHistoryRenderers = useMemo(
    () => ({
      doctorViewEmptyState: {
        title: t(
          'patientDetail.visitHistory.noVisits',
          'No visits for this patient'
        ),
        description: t(
          'patientDetail.visitHistory.noVisitsDescription',
          'Create a visit to see it in the schedule.'
        )
      }
    }),
    [t]
  );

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
        onTimeSlotRangeSelect={tabVisitHistory.handleTimeSlotRangeSelect}
        onTimeSlotWithDoctorPress={
          tabVisitHistory.handleTimeSlotWithDoctorPress
        }
        onTimeSlotRangeWithDoctorSelect={
          tabVisitHistory.handleTimeSlotRangeWithDoctorSelect
        }
        renderers={visitHistoryRenderers}
        onEventPress={
          canEditVisit ? tabVisitHistory.handleShowDetails : undefined
        }
        onEventAccept={
          canEditVisit ? tabVisitHistory.handleEventAccept : undefined
        }
        onEventReject={
          canEditVisit ? tabVisitHistory.handleEventReject : undefined
        }
        onEventsDelete={tabVisitHistory.handleEventsDelete}
        onShowDetails={tabVisitHistory.handleShowDetails}
        onViewPatientPress={tabVisitHistory.handleViewPatientPress}
        onPayInvoicePress={tabVisitHistory.handlePayInvoicePress}
        classNames={VISIT_HISTORY_CALENDAR_CLASS_NAMES}
        showFullScreenButton
        showCountSection={!isMobile}
        isFullScreen={patientDetail.isFullScreen}
        onFullScreenToggle={patientDetail.toggleFullScreen}
        patientsCount={1}
      />
      <DeleteVisitDialog dialog={tabVisitHistory.deleteVisitDialog} />
    </div>
  );
}
