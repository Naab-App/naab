import { useCallback, useEffect, useMemo, useState } from 'react';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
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

  const loadedPages = useMemo(
    () =>
      pageQueries.flatMap((query) =>
        query.data !== undefined ? [query.data] : []
      ),
    [pageQueries]
  );

  const patients = useMemo(
    () => loadedPages.flatMap((page) => page.data),
    [loadedPages]
  );

  const lastLoadedPage = loadedPages.at(-1);
  const isAnyPageLoading = pageQueries.some((query) => query.isLoading);
  const hasNextPage = lastLoadedPage?.meta.hasNextPage ?? false;
  const isLoadingNextPage =
    pageCount > 1 &&
    lastLoadedPage?.meta.page !== pageCount &&
    isAnyPageLoading;

  const fetchNextPage = useCallback(() => {
    if (!enabled || !hasNextPage || isAnyPageLoading) return;

    setPageCount((current) => current + 1);
  }, [enabled, hasNextPage, isAnyPageLoading]);

  const firstPageData = pageQueries[0]?.data;
  const raw =
    firstPageData === undefined
      ? undefined
      : {
          ...firstPageData,
          data: patients,
          meta: lastLoadedPage?.meta ?? firstPageData.meta
        };

  return {
    patients,
    isLoading: enabled && isAnyPageLoading,
    isLoadingNextPage,
    hasNextPage,
    fetchNextPage,
    raw
  };
}
