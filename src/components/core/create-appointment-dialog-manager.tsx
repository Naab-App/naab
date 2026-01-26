import { useMemo } from 'react';

import { patients as patientsApi } from '@/api/patients';
import { useRouterState } from '@tanstack/react-router';

import { CreateAppointmentDialog } from '@/components/pages/_app/patient-detail/create-appointment-dialog';
import { useCreateAppointmentDialog } from '@/hooks/pages/_app/patient-detail/create-appointment-dialog';
import type { CreateAppointmentDialogPatient } from '@/stores/create-appointment-dialog';

export function CreateAppointmentDialogManager() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const routePatientId = useMemo(() => {
    const match = pathname.match(/^\/patients\/([^/]+)\/?$/);
    return match?.[1];
  }, [pathname]);
  const cachedPatientQuery = patientsApi.useGetPatient(routePatientId ?? '', {
    enabled: false
  });
  const patientData = cachedPatientQuery.data ?? null;

  const defaultPatient = useMemo<CreateAppointmentDialogPatient | null>(() => {
    if (!patientData) {
      return null;
    }
    return {
      id: patientData.id,
      firstName: patientData.firstName,
      lastName: patientData.lastName,
      customId: patientData.customId ?? null,
      photoUrl: patientData.photoUrl ?? null,
      primaryDentistId: patientData.primaryDentistId ?? null,
      organizationId: patientData.organizationId
    };
  }, [patientData]);

  const createAppointmentDialog = useCreateAppointmentDialog({
    defaultPatientId: routePatientId,
    defaultPatient
  });

  return (
    <CreateAppointmentDialog
      createAppointmentDialog={createAppointmentDialog}
    />
  );
}
