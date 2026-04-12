import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import type { PrescriptionTemplateListFilters } from '@/api/prescription-templates/types';
import type { PrescriptionTabFilter } from '@/schemas/routes/_app/prescriptions';
import { keepPreviousData } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { PrescriptionsTable } from '@/components/pages/_app/prescriptions';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { usePrescriptionTemplates } from '@/hooks/pages/_app/prescriptions';
import { serializeBackendRuleFilter } from '@/utils/common/filter-serializer';

type PrescriptionTemplateSortBy = NonNullable<
  PrescriptionTemplateListFilters['sortBy']
>;

const COLUMN_SORT_MAPPING: ColumnSortMapping<PrescriptionTemplateSortBy> = {
  name: 'name',
  dosage: 'dosage',
  route: 'route',
  frequency: 'frequency',
  duration: 'duration',
  updatedAt: 'updatedAt'
};

export function PrescriptionsPage() {
  const navigate = useNavigate();
  const searchParams = useSearch({ from: '/_app/medicines' });
  const editId = searchParams?.editId;
  const highlightId = searchParams?.highlightId;
  const tab = searchParams?.tab;
  const filters = searchParams?.filters;
  const [search, setSearch] = useState('');
  const serverSort = useServerSort(COLUMN_SORT_MAPPING);
  const tabFilter = (tab ?? 'all') as PrescriptionTabFilter;

  const queryParams = useMemo(() => {
    const params: PrescriptionTemplateListFilters = { limit: 100 };
    if (tabFilter === 'single') {
      params.filter = serializeBackendRuleFilter({
        field: 'medicationCount',
        operator: 'eq',
        value: 1
      });
    } else if (tabFilter === 'multiple') {
      params.filter = serializeBackendRuleFilter({
        field: 'medicationCount',
        operator: 'gt',
        value: 1
      });
    }
    if (search) {
      params.search = search;
    }
    if (serverSort.sortParams.sortBy) {
      params.sortBy = serverSort.sortParams.sortBy;
      params.sortOrder = serverSort.sortParams.sortOrder;
    }

    return params;
  }, [search, serverSort.sortParams, tabFilter]);

  const templatesQuery = api.prescriptionTemplates.hooks.useGetTemplates(
    queryParams,
    { placeholderData: keepPreviousData }
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  const handleTabFilterChange = useCallback(
    (value: PrescriptionTabFilter) => {
      navigate({
        to: '/medicines',
        search: (prev) => ({
          ...prev,
          tab: value === 'all' ? undefined : value
        })
      });
    },
    [navigate]
  );

  const prescriptionTemplates = usePrescriptionTemplates({
    templatesData: templatesQuery.data?.data ?? [],
    isLoading: templatesQuery.isLoading,
    isFetching: templatesQuery.isFetching,
    tabFilter,
    onTabFilterChange: handleTabFilterChange,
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
      prescriptionTemplates.templateDialog.openEdit({
        id: template.id,
        name: template.name,
        medicationCount: template.medicationCount,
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
  }, [
    editId,
    templatesQuery.data,
    prescriptionTemplates.templateDialog,
    navigate
  ]);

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
    />
  );
}
