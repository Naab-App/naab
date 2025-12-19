import { PatientsTable } from '@/components/pages/_app/patients';
import { usePatients } from '@/hooks/pages/_app/patients';

export function PatientsPage() {
  const patients = usePatients();
  const patientsTableProps = { patients };

  return <PatientsTable props={patientsTableProps} />;
}
