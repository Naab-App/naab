import type { CalendarEvent } from '@/@types/common/big-calendar';
import { dentistsListQueryOptions } from '@/api/dentists';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { BigCalendar } from '@/components/common/big-calendar';
import { TransferAppointmentDialog } from '@/components/common/transfer-appointment-dialog';
import { PERMISSIONS } from '@/constants/core/route-permissions';
import { useBreakpoint, usePermissions } from '@/hooks/common';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTabAppointmentHistory } from '@/hooks/pages/_app/patient-detail/tab-appointment-history';
import { useCreateAppointmentDialogStore } from '@/stores/create-appointment-dialog';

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
  const openCreateAppointmentDialog = useCreateAppointmentDialogStore(
    (state) => state.open
  );
  const dentistsQuery = useQuery(dentistsListQueryOptions());
  const hasDoctors =
    dentistsQuery.data?.data && dentistsQuery.data.data.length > 0;
  const { hasPermission } = usePermissions();
  const canCreateAppointment = hasPermission(PERMISSIONS.APPOINTMENTS_CREATE);
  const canEditAppointment = hasPermission(PERMISSIONS.APPOINTMENTS_UPDATE);

  const patientPayload = patient
    ? {
        id: patient.id,
        firstName: patient.firstName,
        lastName: patient.lastName,
        customId: patient.customId ?? null,
        photoUrl: patient.avatar ?? null,
        primaryDentistId: patient.primaryDentistId ?? null,
        organizationId: patient.organizationId
      }
    : null;

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background-base">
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
                if (!event.patientId || !event.dentistId) return;
                openCreateAppointmentDialog({
                  editData: {
                    id: String(event.id),
                    patientId: event.patientId,
                    dentistId: event.dentistId,
                    startTime: event.startDate,
                    endTime: event.endDate
                  },
                  ...(patientPayload
                    ? { patientId: patientPayload.id, patient: patientPayload }
                    : {})
                });
              }
            : undefined
        }
        onTimeSlotPress={
          hasDoctors && canCreateAppointment
            ? (date, hour, minute) =>
                openCreateAppointmentDialog({
                  date,
                  hour,
                  minute,
                  ...(patientPayload
                    ? { patientId: patientPayload.id, patient: patientPayload }
                    : {})
                })
            : undefined
        }
        onTimeSlotWithDoctorPress={
          hasDoctors && canCreateAppointment
            ? (date, hour, minute, doctorId) =>
                openCreateAppointmentDialog({
                  date,
                  hour,
                  minute,
                  dentistId: doctorId,
                  ...(patientPayload
                    ? { patientId: patientPayload.id, patient: patientPayload }
                    : {})
                })
            : undefined
        }
        classNames={{
          header: 'px-0',
          viewContainer: 'flex-1 overflow-hidden'
        }}
        showFullScreenButton
        showCountSection={!isMobile}
        isFullScreen={patientDetail.isFullScreen}
        onFullScreenToggle={patientDetail.toggleFullScreen}
      />
      <TransferAppointmentDialog
        onConfirm={tabAppointmentHistory.confirmTransfer}
      />
    </div>
  );
}
