import { useCallback, useEffect, useMemo, useState } from 'react';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import type { PatientSummaryListResponse } from '@/lib/convex/data/patients/types';
import { useQueries } from '@tanstack/react-query';
import { CREATE_VISIT_DIALOG_PATIENT_SUMMARY_LIMIT } from '@/constants/core/create-visit-dialog';
import { getTrimmedName } from '@/utils/common/trimmed-string';

export function usePatientSummaryList(
  search: string | undefined,
  enabled: boolean
) {
  const normalizedSearch = getTrimmedName(search) ?? undefined;
  const [pageCount, setPageCount] = useState(1);

  useEffect(() => {
    setPageCount(1);
  }, [enabled, normalizedSearch]);

  const pageQueries = useQueries({
    queries: useMemo(
      () =>
        Array.from({ length: pageCount }, (_, index) =>
          patientQueries.summary(
            {
              page: index + 1,
              limit: CREATE_VISIT_DIALOG_PATIENT_SUMMARY_LIMIT,
              search: normalizedSearch
            },
            enabled
          )
        ),
      [pageCount, normalizedSearch, enabled]
    )
  });

  const patients = useMemo(
    () => pageQueries.flatMap((query) => query.data?.data ?? []),
    [pageQueries]
  );

  const latestLoadedPage = useMemo(
    () =>
      pageQueries.reduce<PatientSummaryListResponse | undefined>(
        (latest, query) => {
          const page = query.data;
          if (!page) return latest;

          return !latest || page.meta.page > latest.meta.page ? page : latest;
        },
        undefined
      ),
    [pageQueries]
  );
  const firstPageData = pageQueries[0]?.data;
  const loadedPageCount = pageQueries.filter((query) => query.data).length;
  const isAnyPageLoading = pageQueries.some((query) => query.isLoading);
  const hasNextPage = latestLoadedPage?.meta.hasNextPage ?? false;
  const isLoadingNextPage =
    loadedPageCount > 0 &&
    loadedPageCount < pageCount &&
    isAnyPageLoading;

  const fetchNextPage = useCallback(() => {
    if (!enabled || !hasNextPage || isAnyPageLoading) return;

    setPageCount((current) => current + 1);
  }, [enabled, hasNextPage, isAnyPageLoading]);

  const raw = useMemo(() => {
    if (!firstPageData) return undefined;

    return {
      ...firstPageData,
      data: patients,
      meta: latestLoadedPage?.meta ?? firstPageData.meta
    };
  }, [firstPageData, latestLoadedPage?.meta, patients]);

  return {
    patients,
    isLoading: enabled && isAnyPageLoading,
    isLoadingNextPage,
    hasNextPage,
    fetchNextPage,
    raw
  };
}
