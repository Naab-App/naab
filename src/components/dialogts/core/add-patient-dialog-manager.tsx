import { useEffect } from 'react';
import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-table/patient-dialog';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useDialogsStore } from '@/stores/dialogs/store';

export function AddPatientDialogManager() {
  const isStoreOpen = useDialogsStore((state) => state.isOpen('addPatient'));
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission(PERMISSIONS.PATIENTS_CREATE);
  const patientDialog = usePatientDialog();

  useEffect(() => {
    if (!isStoreOpen) return;

    useDialogsStore.getState().close('addPatient');

    if (canCreate) {
      patientDialog.openDialog();
    }
  }, [isStoreOpen, canCreate, patientDialog.openDialog]);

  if (!canCreate) return null;

  return <PatientDialog patientDialog={patientDialog} />;
}
