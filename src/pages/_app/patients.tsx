import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common/api-helpers';
import { useQueryClient } from '@tanstack/react-query';
import { PatientsTable } from '@/components/pages/_app/patients/patients-table/patients-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { usePatients } from '@/hooks/pages/_app/patients';

export function PatientsPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = usePermissions();
  const canReadPatients = hasPermission(PERMISSIONS.PATIENTS_READ);

  const patientsQuery = api.patients.hooks.useGetPatients(undefined, {
    enabled: canReadPatients
  });

  const patients = usePatients({
    patientsData: patientsQuery.data ?? createEmptyPaginatedResponse(),
    isFetching: patientsQuery.isFetching
  });

  const prefetchTabData = async () => {
    if (!canReadPatients) {
      return;
    }
    await queryClient.ensureQueryData(
      api.patients.queryOptions.list(undefined)
    );
  };

  return <PatientsTable patients={patients} onTabPrefetch={prefetchTabData} />;
}
