import { Patients } from '@/components/pages/_app/patients';
import { usePatients } from '@/hooks/pages/_app/patients';

export function PatientsPage() {
  const patients = usePatients();
  const patientsProps = { patients };
  return <Patients props={patientsProps} />;
}
