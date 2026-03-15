import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import type { PrescriptionTemplateListFilters } from '@/api/prescription-templates/types';
import { keepPreviousData } from '@tanstack/react-query';
import { getRouteApi, useNavigate, useSearch } from '@tanstack/react-router';
import { PrescriptionsTable } from '@/components/pages/_app/prescriptions';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { usePrescriptionTemplates } from '@/hooks/pages/_app/prescriptions';

type PrescriptionTemplateSortBy = NonNullable<
  PrescriptionTemplateListFilters['sortBy']
>;

const COLUMN_SORT_MAPPING: ColumnSortMapping<PrescriptionTemplateSortBy> = {
  name: 'name',
  updatedAt: 'createdAt'
};
const routeApi = getRouteApi('/_app/medicines');

export function PrescriptionsPage() {
  const loaderData = routeApi.useLoaderData();
  const navigate = useNavigate();
  const searchParams = useSearch({ from: '/_app/medicines' });
  const editId = searchParams?.editId;
  const highlightId = searchParams?.highlightId;
  const tab = searchParams?.tab;
  const filters = searchParams?.filters;
  const [search, setSearch] = useState('');
  const serverSort = useServerSort(COLUMN_SORT_MAPPING);

  const queryParams = useMemo(() => {
    const params: PrescriptionTemplateListFilters = { limit: 100 };
    if (search) {
      params.search = search;
    }
    if (serverSort.sortParams.sortBy) {
      params.sortBy = serverSort.sortParams.sortBy;
      params.sortOrder = serverSort.sortParams.sortOrder;
    }

    return params;
  }, [search, serverSort.sortParams]);

  const templatesQuery = api.prescriptionTemplates.hooks.useGetTemplates(
    queryParams,
    { placeholderData: keepPreviousData }
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  const prescriptionTemplates = usePrescriptionTemplates({
    templatesData: templatesQuery.data?.data ?? [],
    isLoading: templatesQuery.isLoading,
    isFetching: templatesQuery.isFetching,
    onSearchChange: handleSearchChange
  });

  const editIdConsumedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!editId || editIdConsumedRef.current === editId) return;
    if (!templatesQuery.data?.data) return;
    editIdConsumedRef.current = editId;
    const template = templatesQuery.data.data.find((t) => t.id === editId);
    if (template) {
      const primaryMedication = [...template.medications].sort(
        (a, b) => a.sortOrder - b.sortOrder
      )[0];
      prescriptionTemplates.editDialog.open({
        id: template.id,
        name: template.name,
        dosage: primaryMedication?.dosage ?? null,
        route: primaryMedication?.route ?? null,
        frequency: primaryMedication?.frequency ?? null,
        duration: primaryMedication?.duration ?? null,
        specialInstructions: primaryMedication?.specialInstructions ?? null,
        createdAt: template.createdAt,
        updatedAt: template.updatedAt
      });
    }
    navigate({
      to: '/medicines',
      search: { editId: undefined },
      replace: true
    });
  }, [editId, templatesQuery.data, prescriptionTemplates.editDialog, navigate]);

  const handleHighlightHandled = useCallback(() => {
    navigate({
      to: '/medicines',
      search: {
        tab,
        filters,
        editId: undefined,
        highlightId: undefined
      },
      replace: true
    });
  }, [filters, navigate, tab]);

  return (
    <PrescriptionsTable
      prescriptionTemplates={prescriptionTemplates}
      highlightedRowId={highlightId}
      onHighlightHandled={handleHighlightHandled}
      serverSort={serverSort}
      showInitialSkeleton={loaderData.showInitialSkeleton}
    />
  );
}
