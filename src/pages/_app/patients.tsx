import { PatientsDialogs } from '@/components/dialogts/pages/_app/patients/patients-dialog/patients-dialogs';
import { PatientsTable } from '@/components/pages/_app/patients/patients-table';
import { usePatientsPage } from '@/hooks/pages/_app/patients-page';

export function PatientsPage() {
  const patientsPage = usePatientsPage();

  return (
    <>
      <PatientsTable {...patientsPage} />
      <PatientsDialogs patientsPage={patientsPage} />
    </>
  );
}
