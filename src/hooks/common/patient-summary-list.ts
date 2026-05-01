import { hooks as patientsHooks } from '@/lib/convex/data/patients';

const PATIENT_SUMMARY_LIST_LIMIT = 200;
const fetchNextPage = async () => undefined;

export function usePatientSummaryList(
  search: string | undefined,
  enabled: boolean
) {
  const normalizedSearch = search?.trim();
  const summaryQuery = patientsHooks.useGetPatientsSummary(
    {
      limit: PATIENT_SUMMARY_LIST_LIMIT,
      search: normalizedSearch || undefined
    },
    { enabled }
  );

  return {
    patients: summaryQuery.data?.data ?? [],
    isLoading: summaryQuery.isLoading,
    isLoadingNextPage: false,
    hasNextPage: false,
    fetchNextPage,
    raw: summaryQuery.data
  };
}
