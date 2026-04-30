import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { MedicineSortBy } from '@/lib/convex/data/medicines';
import { medicines as medicinesApi } from '@/lib/convex/data/medicines';
import type { MedicineTabFilter } from '@/schemas/routes/_app/medicines';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useMedicines } from '@/hooks/pages/_app/medicines';

const COLUMN_SORT_MAPPING: ColumnSortMapping<MedicineSortBy> = {
  name: 'name',
  dosage: 'dosage',
  route: 'route',
  frequency: 'frequency',
  duration: 'duration',
  updatedAt: 'updatedAt'
};

export type MedicinesPageResultHook = ReturnType<typeof useMedicinesPage>;

export function useMedicinesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const searchParams = useSearch({ from: '/_app/medicines' });
  const editId = searchParams?.editId;
  const highlightId = searchParams?.highlightId;
  const tab = searchParams?.tab;
  const filters = searchParams?.filters;
  const [search, setSearch] = useState('');
  const tableSort = useTableSort(COLUMN_SORT_MAPPING);
  const tabFilter = (tab ?? 'all') as MedicineTabFilter;
  const filterFields = useMemo<FilterFieldDefinition[]>(
    () => [
      {
        id: 'name',
        label: t('medicinesPage.columns.name'),
        type: 'string'
      },
      {
        id: 'dosage',
        label: t('patientDetail.prescriptions.dialog.dosage'),
        type: 'string'
      },
      {
        id: 'route',
        label: t('patientDetail.prescriptions.dialog.route'),
        type: 'string'
      },
      {
        id: 'frequency',
        label: t('patientDetail.prescriptions.dialog.frequency'),
        type: 'string'
      },
      {
        id: 'duration',
        label: t('patientDetail.prescriptions.dialog.duration'),
        type: 'string'
      },
      {
        id: 'specialInstructions',
        label: t('patientDetail.prescriptions.dialog.specialInstructions'),
        type: 'string'
      },
      {
        id: 'medicationCount',
        label: t('patientDetail.prescriptions.columns.medications'),
        type: 'number'
      },
      {
        id: 'updatedAt',
        label: t('medicinesPage.columns.date'),
        type: 'date'
      }
    ],
    [t]
  );
  const { onFiltersChange } = useUrlFilterSync({ to: '/medicines' });
  const tableFilters = useServerAdvancedFilters({
    fields: filterFields,
    feature: 'medicines',
    initialFilterParam: filters,
    onFiltersChange
  });
  const medicinesQuery = medicinesApi.useGetMedicines({
    search: search || undefined,
    filter: tableFilters.serializedFilter,
    sortBy: tableSort.sortParams.sortBy,
    sortOrder: tableSort.sortParams.sortOrder,
    tab: tabFilter === 'all' ? undefined : tabFilter
  });

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  const handleTabFilterChange = useCallback(
    (value: MedicineTabFilter) => {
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

  const medicines = useMedicines({
    medicinesData: medicinesQuery.medicines,
    isLoading: medicinesQuery.isLoading,
    isFetching: medicinesQuery.isFetching,
    tabFilter,
    onTabFilterChange: handleTabFilterChange,
    onSearchChange: handleSearchChange
  });

  const editIdConsumedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!editId || editIdConsumedRef.current === editId) return;
    if (medicinesQuery.medicines.length === 0) return;
    editIdConsumedRef.current = editId;
    const medicine = medicinesQuery.medicines.find(
      (item) => item.id === editId
    );
    if (medicine) {
      medicines.medicineDialog.openEdit(medicine);
    }
    navigate({
      to: '/medicines',
      search: { editId: undefined },
      replace: true
    });
  }, [editId, medicines.medicineDialog, medicinesQuery.medicines, navigate]);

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

  return {
    medicines,
    advancedFilters: tableFilters.advancedFilters,
    highlightedRowId: highlightId,
    onHighlightHandled: handleHighlightHandled,
    tableSort
  };
}
