import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  PrescriptionResponse,
  PrescriptionStatus
} from '@/lib/convex/api';
import { hooks as prescriptionsHooks } from '@/lib/convex/data/prescriptions';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { getPrescriptionFilterFields } from '@/constants/pages/_app/patient-detail/prescriptions-filter-fields';

export interface PatientPrescriptionsPagePropsHook {
  patientDetail: PatientDetailHook;
}

export function usePatientPrescriptionsPage(
  props: PatientPrescriptionsPagePropsHook
) {
  const { t } = useTranslation();
  const patientId = props.patientDetail.patientId;
  const [tabFilter, setTabFilter] = useState<'all' | PrescriptionStatus>('all');
  const prescriptionFilterFields = useMemo(
    () => getPrescriptionFilterFields(t),
    [t]
  );
  const tableFilters = useServerAdvancedFilters({
    fields: prescriptionFilterFields,
    feature: 'prescriptions'
  });

  const prescriptionsQuery = prescriptionsHooks.useGetPrescriptions({
    patientId
  });

  const baseRows = useMemo(
    () => prescriptionsQuery.data?.data ?? [],
    [prescriptionsQuery.data]
  );
  const data = useMemo((): PrescriptionResponse[] => {
    return tableFilters.advancedFilters.filterData(baseRows);
  }, [baseRows, tableFilters.advancedFilters, tableFilters.serializedFilter]);

  return {
    data,
    advancedFilters: tableFilters.advancedFilters,
    tabFilter,
    onTabFilterChange: setTabFilter,
    isLoading: prescriptionsQuery.isLoading,
    isFetching: prescriptionsQuery.isFetching
  };
}

export type PatientPrescriptionsPageResult = ReturnType<
  typeof usePatientPrescriptionsPage
>;
