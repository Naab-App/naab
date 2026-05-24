import { useMemo, useState } from 'react';
import { useSession } from '@/lib/convex/data/auth';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { hooks as treatmentsHooks } from '@/lib/convex/data/treatments';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/debounce';
import { useDefaultBranchId } from '@/hooks/common/default-branch';
import { compareTreatmentCatalogNewestFirst } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import type { TreatmentCatalogItem } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';

export function useTeethDiagramCatalog() {
  const [catalogSearch, setCatalogSearch] = useState('');
  const debouncedCatalogSearch = useDebounce(
    catalogSearch,
    SEARCH_INPUT_DEBOUNCE_MS
  );
  const sessionQuery = useSession();
  const currentUserId = sessionQuery.data?.user?.id;

  const dentistsSummaryQuery = dentistsHooks.useGetDentistsSummary({
    page: 1,
    limit: 100
  });
  const branchesQuery = branchesHooks.useGetBranches({
    limit: 100,
    isActive: true
  });

  const dentistOptions = useMemo(
    () =>
      (dentistsSummaryQuery.data?.data ?? []).filter(
        (dentist) => dentist.isArchived !== true
      ),
    [dentistsSummaryQuery.data?.data]
  );
  const branchOptions = useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );

  const defaultDentistId = useMemo(() => {
    if (!currentUserId) return null;

    return (
      dentistOptions.find((d) => d.userId === currentUserId)?.id ??
      dentistOptions[0]?.id ??
      null
    );
  }, [currentUserId, dentistOptions]);

  const defaultBranchId = useDefaultBranchId(branchOptions) ?? null;

  const debouncedCatalogSearchValue = debouncedCatalogSearch.trim();
  const hasDebouncedCatalogSearch = debouncedCatalogSearchValue.length > 0;
  const allTreatmentsCatalogQuery = treatmentsHooks.useGetTreatmentsSummary(
    undefined,
    {
      staleWhileRevalidate: true
    }
  );
  const treatmentsCatalogQuery = treatmentsHooks.useGetTreatmentsSummary(
    {
      isActive: true
    },
    {
      staleWhileRevalidate: true
    }
  );
  const filteredTreatmentsCatalogQuery =
    treatmentsHooks.useGetTreatmentsSummary(
      {
        isActive: true,
        search: debouncedCatalogSearchValue
      },
      {
        enabled: hasDebouncedCatalogSearch,
        staleWhileRevalidate: true
      }
    );

  const treatmentsCatalog = useMemo<TreatmentCatalogItem[]>(() => {
    const data = treatmentsCatalogQuery.data?.data ?? [];

    return [...data].sort(compareTreatmentCatalogNewestFirst);
  }, [treatmentsCatalogQuery.data]);
  const isTreatmentsCatalogEmpty =
    (allTreatmentsCatalogQuery.data?.data.length ??
      treatmentsCatalog.length) === 0;

  const treatmentsCatalogMap = useMemo(
    () => new Map(treatmentsCatalog.map((t) => [t.id, t])),
    [treatmentsCatalog]
  );

  const filteredCatalog = useMemo<TreatmentCatalogItem[]>(() => {
    if (!hasDebouncedCatalogSearch) {
      return treatmentsCatalog;
    }

    const data = filteredTreatmentsCatalogQuery.data?.data ?? [];

    return [...data].sort(compareTreatmentCatalogNewestFirst);
  }, [
    filteredTreatmentsCatalogQuery.data,
    hasDebouncedCatalogSearch,
    treatmentsCatalog
  ]);

  const isCatalogFiltering =
    catalogSearch !== debouncedCatalogSearch ||
    allTreatmentsCatalogQuery.isLoading ||
    treatmentsCatalogQuery.isLoading ||
    (hasDebouncedCatalogSearch && filteredTreatmentsCatalogQuery.isLoading);

  return {
    catalogSearch,
    setCatalogSearch,
    treatmentsCatalog,
    isTreatmentsCatalogEmpty,
    filteredCatalog,
    isCatalogFiltering,
    treatmentsCatalogMap,
    dentistOptions,
    branchOptions,
    defaultDentistId,
    defaultBranchId,
    isDentistsLoading: dentistsSummaryQuery.isPending,
    isBranchesLoading: branchesQuery.isPending
  };
}
