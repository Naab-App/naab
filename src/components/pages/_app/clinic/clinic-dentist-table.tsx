import { DentistEarningsTable } from '@/components/common/dentist-earnings-table';
import { useClinic } from '@/hooks/pages/_app/clinic/clinic';

export function ClinicDentistTable() {
  const clinic = useClinic();

  return (
    <DentistEarningsTable
      dentists={clinic.summary?.byDentist ?? []}
      translationPrefix="clinic.dentistEarnings"
    />
  );
}
