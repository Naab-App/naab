import { useMemo } from 'react';

import { patients as patientsApi } from '@/api/patients';
import { useRouterState } from '@tanstack/react-router';

import { AddTreatmentPlanDialog } from '@/components/pages/_app/patient-detail/treatment-plans/add-treatment-plan-dialog';
import { useAddTreatmentPlanDialog } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';
import type { AddTreatmentPlanDialogPatient } from '@/stores/dialogs';

export function AddTreatmentPlanDialogManager() {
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

  const defaultPatient = useMemo<AddTreatmentPlanDialogPatient | null>(() => {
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

  const addTreatmentPlanDialog = useAddTreatmentPlanDialog({
    patientId: routePatientId,
    defaultPatient,
    useStore: true
  });

  return <AddTreatmentPlanDialog dialog={addTreatmentPlanDialog} />;
}
