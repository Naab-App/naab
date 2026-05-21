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

  const loadedPages = useMemo(
    () =>
      pageQueries
        .map((query) => query.data)
        .filter(
          (page): page is PatientSummaryListResponse => page !== undefined
        )
        .sort((left, right) => left.meta.page - right.meta.page),
    [pageQueries]
  );

  const patients = useMemo(() => {
    const seenPatientIds = new Set<string>();

    return loadedPages.flatMap((page) =>
      page.data.filter(
        (patient) =>
          !seenPatientIds.has(patient.id) && !!seenPatientIds.add(patient.id)
      )
    );
  }, [loadedPages]);

  const lastLoadedPage = loadedPages.at(-1);
  const hasNextPage = lastLoadedPage?.meta.hasNextPage ?? false;
  const isAnyPageLoading = pageQueries.some((query) => query.isLoading);
  const isLoadingNextPage =
    pageCount > 1 &&
    !loadedPages.some((page) => page.meta.page === pageCount) &&
    isAnyPageLoading;

  const fetchNextPage = useCallback(() => {
    if (!enabled || !hasNextPage || isAnyPageLoading) return;

    setPageCount((current) => (current === pageCount ? current + 1 : current));
  }, [enabled, hasNextPage, isAnyPageLoading, pageCount]);

  const firstPageData = pageQueries[0]?.data;
  const raw = useMemo(
    () =>
      firstPageData
        ? {
            ...firstPageData,
            data: patients,
            meta: lastLoadedPage?.meta ?? firstPageData.meta
          }
        : undefined,
    [firstPageData, lastLoadedPage?.meta, patients]
  );

  return {
    patients,
    isLoading: enabled && isAnyPageLoading,
    isLoadingNextPage,
    hasNextPage,
    fetchNextPage,
    raw
  };
}
