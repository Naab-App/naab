import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-dialog/patient-dialog';
import type { PatientsPageResultHook } from '@/hooks/pages/_app/patients-page';

interface PatientsDialogsProps {
  patientsPage: PatientsPageResultHook;
}

export function PatientsDialogs(props: PatientsDialogsProps) {
  return <PatientDialog patientDialog={props.patientsPage.patients.patientDialog} />;
}
