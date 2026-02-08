import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useTranslation } from 'react-i18next';

import { BigCalendar } from '@/components/common/big-calendar';
import { NavigateToAppointmentDialog } from '@/components/common/navigate-to-appointment-dialog';
import { TransferAppointmentDialog } from '@/components/common/transfer-appointment-dialog';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useBreakpoint, usePermissions } from '@/hooks/common';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTabAppointmentHistory } from '@/hooks/pages/_app/patient-detail/tab-appointment-history';
import { useDialogsStore } from '@/stores/dialogs';

interface TabAppointmentHistoryProps {
  patientDetail: PatientDetailHook;
}

export function TabAppointmentHistory(props: TabAppointmentHistoryProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const patientDetail = props.patientDetail;
  const patient = patientDetail.patient;
  const patientName = patient
    ? `${patient.firstName} ${patient.lastName}`.trim()
    : undefined;
  const tabAppointmentHistory = useTabAppointmentHistory(
    patientDetail.patientId,
    patientName
  );
  const openFn = useDialogsStore((state) => state.open);
  const openNavigateToAppointmentDialog = (event: CalendarEvent) =>
    openFn('navigateToAppointment', event);
  const { hasPermission } = usePermissions();
  const canEditAppointment = hasPermission(PERMISSIONS.APPOINTMENTS_UPDATE);

  return (
    <div className="flex flex-col h-full bg-background-base -mx-4">
      <BigCalendar
        events={tabAppointmentHistory.events}
        users={tabAppointmentHistory.users}
        doctors={tabAppointmentHistory.doctors}
        view={tabAppointmentHistory.view}
        rangeDays={tabAppointmentHistory.rangeDays}
        selectedDate={tabAppointmentHistory.selectedDate}
        onViewChange={tabAppointmentHistory.setView}
        onRangeDaysChange={tabAppointmentHistory.setRangeDays}
        onSelectedDateChange={tabAppointmentHistory.setSelectedDate}
        onEventDrop={tabAppointmentHistory.handleEventDrop}
        onEventResize={tabAppointmentHistory.handleEventResize}
        onEventDoctorChange={tabAppointmentHistory.handleEventDoctorChange}
        onTimeSlotPress={tabAppointmentHistory.handleTimeSlotPress}
        onTimeSlotWithDoctorPress={tabAppointmentHistory.handleTimeSlotWithDoctorPress}
        renderers={{
          doctorViewEmptyState: {
            title: t('patientDetail.appointmentHistory.noTreatmentPlans'),
            description: t(
              'patientDetail.appointmentHistory.noTreatmentPlansDescription'
            )
          }
        }}
        onEventPress={
          canEditAppointment
            ? (event: CalendarEvent) => {
              if (!event.patientId || !event.treatmentPlanId) return;
              openNavigateToAppointmentDialog(event);
            }
            : undefined
        }
        onMarkLate={tabAppointmentHistory.handleMarkLate}
        onShowDetails={tabAppointmentHistory.handleShowDetails}
        onViewPatientPress={tabAppointmentHistory.handleViewPatientPress}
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
      <TransferAppointmentDialog
        onConfirm={tabAppointmentHistory.confirmTransfer}
      />
      <NavigateToAppointmentDialog />
    </div>
  );
}
