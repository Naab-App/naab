import { useEffect } from 'react';
import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-dialog-patient-dialog';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useDialogsStore } from '@/stores/dialogs/store';

export function AddPatientDialogManager() {
  const isStoreOpen = useDialogsStore((state) => state.isOpen('addPatient'));
  const patientDialog = usePatientDialog();

  useEffect(() => {
    if (!isStoreOpen) return;

    useDialogsStore.getState().close('addPatient');

    patientDialog.openDialog();
  }, [isStoreOpen, patientDialog.openDialog]);

  return <PatientDialog patientDialog={patientDialog} />;
}
