import { useMemo, useState } from 'react';
import { medicines as medicinesApi } from '@/lib/convex/data/medicines';
import type {
  GetPrescriptionsQueryParams,
  PrescriptionResponse
} from '@/lib/convex/data/prescriptions';
import { hooks as prescriptionsHooks } from '@/lib/convex/data/prescriptions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';

export interface PatientPrescriptionsPagePropsHook {
  patientDetail: PatientDetailHook;
}

export function usePatientPrescriptionsPage(
  props: PatientPrescriptionsPagePropsHook
) {
  const patientId = props.patientDetail.patientId;
  const [search, setSearch] = useState('');

  const queryParams = useMemo<GetPrescriptionsQueryParams>(() => {
    const params: GetPrescriptionsQueryParams = { patientId };
    const trimmedSearch = search.trim();

    if (trimmedSearch) {
      params.search = trimmedSearch;
    }

    return params;
  }, [patientId, search]);

  const prescriptionsQuery =
    prescriptionsHooks.useGetPrescriptions(queryParams);
  const sourcePrescriptionsQuery = prescriptionsHooks.useGetPrescriptions({
    patientId
  });
  const medicinesCatalogQuery = medicinesApi.useGetMedicines();

  const baseRows = useMemo(
    () => prescriptionsQuery.data ?? [],
    [prescriptionsQuery.data]
  );

  return {
    data: baseRows as PrescriptionResponse[],
    onSearchChange: setSearch,
    isSourceEmpty:
      sourcePrescriptionsQuery.data !== undefined &&
      sourcePrescriptionsQuery.data.length === 0,
    isMedicineCatalogEmpty:
      medicinesCatalogQuery.data !== undefined &&
      medicinesCatalogQuery.medicines.length === 0,
    isLoading: prescriptionsQuery.isLoading,
    isFetching: prescriptionsQuery.isFetching
  };
}

export type PatientPrescriptionsPageResult = ReturnType<
  typeof usePatientPrescriptionsPage
>;
