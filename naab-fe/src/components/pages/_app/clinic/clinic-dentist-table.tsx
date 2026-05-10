import { clinic } from '@/lib/convex/data/clinic';
import { DentistEarningsTable } from '@/components/common/dentist-earnings-table';

export function ClinicDentistTable() {
  const dentistInformationQuery = clinic.useGetDentistInformation();

  return (
    <DentistEarningsTable
      dentists={dentistInformationQuery.data?.byDentist ?? []}
      translationPrefix="clinic.dentistEarnings"
    />
  );
}
