import { useMemo, useState } from 'react';
import type {
  GetPrescriptionsQueryParams,
  PrescriptionResponse,
  PrescriptionStatus
} from '@/lib/convex/data/prescriptions';
import { hooks as prescriptionsHooks } from '@/lib/convex/data/prescriptions';
import { useTranslation } from 'react-i18next';
import { getPrescriptionFilterFields } from '@/constants/pages/_app/patient-detail/prescriptions-filter-fields';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';

export interface PatientPrescriptionsPagePropsHook {
  patientDetail: PatientDetailHook;
}

export function usePatientPrescriptionsPage(
  props: PatientPrescriptionsPagePropsHook
) {
  const { t } = useTranslation();
  const patientId = props.patientDetail.patientId;
  const [tabFilter, setTabFilter] = useState<'all' | PrescriptionStatus>('all');
  const [search, setSearch] = useState('');
  const prescriptionFilterFields = useMemo(
    () => getPrescriptionFilterFields(t),
    [t]
  );
  const tableFilters = useServerAdvancedFilters({
    fields: prescriptionFilterFields,
    feature: 'prescriptions'
  });

  const queryParams = useMemo<GetPrescriptionsQueryParams>(() => {
    const params: GetPrescriptionsQueryParams = { patientId };
    const trimmedSearch = search.trim();

    if (tabFilter === 'active' || tabFilter === 'cancelled') {
      params.status = tabFilter;
    }
    if (trimmedSearch) {
      params.search = trimmedSearch;
    }
    if (tableFilters.serializedFilter) {
      params.filter = tableFilters.serializedFilter;
    }

    return params;
  }, [patientId, search, tableFilters.serializedFilter, tabFilter]);

  const prescriptionsQuery = prescriptionsHooks.useGetPrescriptions(queryParams);

  const baseRows = useMemo(
    () => prescriptionsQuery.data ?? [],
    [prescriptionsQuery.data]
  );

  return {
    data: baseRows as PrescriptionResponse[],
    advancedFilters: tableFilters.advancedFilters,
    tabFilter,
    onTabFilterChange: setTabFilter,
    onSearchChange: setSearch,
    isLoading: prescriptionsQuery.isLoading,
    isFetching: prescriptionsQuery.isFetching
  };
}

export type PatientPrescriptionsPageResult = ReturnType<
  typeof usePatientPrescriptionsPage
>;
