import { useCallback, useEffect, useRef, useState } from 'react';
import type { MedicineTabFilter } from '@/schemas/routes/_app/medicines';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { MedicinesTable } from '@/components/pages/_app/medicines';
import { useConvexMedicinesList } from '@/hooks/common/convex-medicines';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { useMedicines } from '@/hooks/pages/_app/medicines';

type MedicineSortBy =
  | 'createdAt'
  | 'dosage'
  | 'duration'
  | 'frequency'
  | 'name'
  | 'route'
  | 'updatedAt';

const COLUMN_SORT_MAPPING: ColumnSortMapping<MedicineSortBy> = {
  name: 'name',
  dosage: 'dosage',
  route: 'route',
  frequency: 'frequency',
  duration: 'duration',
  updatedAt: 'updatedAt'
};

export function MedicinesPage() {
  const navigate = useNavigate();
  const searchParams = useSearch({ from: '/_app/medicines' });
  const editId = searchParams?.editId;
  const highlightId = searchParams?.highlightId;
  const tab = searchParams?.tab;
  const filters = searchParams?.filters;
  const [search, setSearch] = useState('');
  const serverSort = useServerSort(COLUMN_SORT_MAPPING);
  const tabFilter = (tab ?? 'all') as MedicineTabFilter;
  const medicinesQuery = useConvexMedicinesList({
    search: search || undefined,
    sortBy: serverSort.sortParams.sortBy,
    sortOrder: serverSort.sortParams.sortOrder,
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
    const medicine = medicinesQuery.medicines.find((item) => item.id === editId);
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

  return (
    <MedicinesTable
      medicines={medicines}
      highlightedRowId={highlightId}
      onHighlightHandled={handleHighlightHandled}
      serverSort={serverSort}
    />
  );
}
