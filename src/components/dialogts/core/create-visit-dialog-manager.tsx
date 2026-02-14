import { useMemo } from 'react';
import { api } from '@/api';
import { useRouterState } from '@tanstack/react-router';
import { CreateVisitDialog } from '@/components/dialogts/pages/_app/patient-detail/create-visit-dialog';
import { useCreateVisitDialog } from '@/hooks/pages/_app/patient-detail/create-visit-dialog';
import type { CreateVisitDialogPatient } from '@/stores/dialogs/store';

export function CreateVisitDialogManager() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const routePatientId = useMemo(() => {
    const match = pathname.match(/^\/patients\/([^/]+)\/?$/);

    return match?.[1];
  }, [pathname]);

  const cachedPatientQuery = api.patients.hooks.useGetPatient(
    routePatientId ?? '',
    {
      enabled: false
    }
  );
  const patientData = cachedPatientQuery.data ?? null;

  const defaultPatient = useMemo<CreateVisitDialogPatient | null>(() => {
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

  const createVisitDialog = useCreateVisitDialog({
    defaultPatientId: routePatientId,
    defaultPatient,
    isPatientContext: !!routePatientId
  });

  return <CreateVisitDialog createVisitDialog={createVisitDialog} />;
}
