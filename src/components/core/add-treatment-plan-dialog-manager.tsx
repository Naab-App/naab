import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';

import { dentistsListQueryOptions } from '@/api/dentists';
import { patients as patientsApi } from '@/api/patients';
import { AddTreatmentPlanDialog } from '@/components/pages/_app/patient-detail/treatment-plans/add-treatment-plan-dialog';
import { useToast } from '@/hooks/common/use-toast';
import { useKeyboardShortcut } from '@/hooks/core/keyboard-shortcuts';
import { useAddTreatmentPlanDialog } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';
import type { AddTreatmentPlanDialogPatient } from '@/stores/add-treatment-plan-dialog';
import { useAddTreatmentPlanDialogStore } from '@/stores/add-treatment-plan-dialog';
import { useCommandPaletteStore } from '@/stores/command-palette';
import { useOpenDialogsStore } from '@/stores/open-dialogs';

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
  const dentistsQuery = useQuery(dentistsListQueryOptions());
  const toast = useToast();

  useKeyboardShortcut({
    id: 'global.add-treatment-plan',
    key: 'i',
    ctrl: true,
    preventDefault: true,
    handler: () => {
      const isCommandPaletteOpen = useCommandPaletteStore.getState().isOpen;
      if (isCommandPaletteOpen) {
        return;
      }
      const hasOpenDialogs = useOpenDialogsStore.getState().hasOpenDialogs();
      if (hasOpenDialogs) {
        return;
      }
      const hasDoctors =
        dentistsQuery.data?.data && dentistsQuery.data.data.length > 0;
      if (!hasDoctors) {
        toast.error('noDoctorsWarning');
        return;
      }
      useAddTreatmentPlanDialogStore.getState().open({
        patientId: routePatientId,
        patient: defaultPatient ?? undefined,
        isFromKeyboardShortcut: true
      });
    }
  });

  return <AddTreatmentPlanDialog dialog={addTreatmentPlanDialog} />;
}
