import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-dialog/patient-dialog';
import type { UsePatientDialogHook } from '@/hooks/pages/_app/patients/patient-dialog';

interface PatientDialogHostProps {
  patientDialog: UsePatientDialogHook;
}

export function PatientDialogHost(props: PatientDialogHostProps) {
  return <PatientDialog patientDialog={props.patientDialog} />;
}
