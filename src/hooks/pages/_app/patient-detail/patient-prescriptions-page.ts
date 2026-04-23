import { useMemo, useState } from 'react';
import type {
  PrescriptionResponse,
  PrescriptionStatus
} from '@/lib/convex/api';
import { api } from '@/lib/convex/live-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePrescriptionFilterFields } from '@/hooks/pages/_app/patient-detail/prescriptions-filter-fields';

export interface UsePatientPrescriptionsPageOptions {
  patientDetail: PatientDetailHook;
}

export function usePatientPrescriptionsPage(
  options: UsePatientPrescriptionsPageOptions
) {
  const patientId = options.patientDetail.patientId;
  const [tabFilter, setTabFilter] = useState<'all' | PrescriptionStatus>('all');
  const prescriptionFilterFields = usePrescriptionFilterFields();
  const serverFilters = useServerAdvancedFilters({
    fields: prescriptionFilterFields,
    feature: 'prescriptions'
  });

  const prescriptionsQuery = api.prescriptions.hooks.useGetPrescriptions({
    patientId
  });

  const baseRows = useMemo(
    () => prescriptionsQuery.data?.data ?? [],
    [prescriptionsQuery.data]
  );
  const data = useMemo((): PrescriptionResponse[] => {
    return serverFilters.advancedFilters.filterData(baseRows);
  }, [baseRows, serverFilters.advancedFilters, serverFilters.serializedFilter]);

  return {
    data,
    advancedFilters: serverFilters.advancedFilters,
    tabFilter,
    onTabFilterChange: setTabFilter,
    isLoading: prescriptionsQuery.isLoading,
    isFetching: prescriptionsQuery.isFetching
  };
}

export type PatientPrescriptionsPageResult = ReturnType<
  typeof usePatientPrescriptionsPage
>;
