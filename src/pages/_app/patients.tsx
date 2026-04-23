import { PatientsTable } from '@/components/pages/_app/patients/patients-table/patients-table';
import { usePatientsPage } from '@/hooks/pages/_app/patients-page';

export function PatientsPage() {
  const patientsPage = usePatientsPage();

  return <PatientsTable {...patientsPage} />;
}
