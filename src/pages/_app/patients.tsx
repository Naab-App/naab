import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-dialog/patient-dialog';
import { PatientsTable } from '@/components/pages/_app/patients/patients-table';
import { usePatientsPage } from '@/hooks/pages/_app/patients-page';

export function PatientsPage() {
  const patientsPage = usePatientsPage();

  return (
    <>
      <PatientsTable {...patientsPage} />
      <PatientDialog patientDialog={patientsPage.patients.patientDialog} />
    </>
  );
}
