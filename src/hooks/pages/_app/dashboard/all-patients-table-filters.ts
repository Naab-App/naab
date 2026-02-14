import * as React from 'react';
import type {
  AllPatientsTableHook,
  FilterStatus
} from '@/hooks/pages/_app/dashboard/all-patients-table';

interface UseAllPatientsTableFiltersProps {
  allPatientsTable: AllPatientsTableHook;
}

export type UseAllPatientsTableFiltersHook = ReturnType<
  typeof useAllPatientsTableFilters
>;

export function useAllPatientsTableFilters(
  props: UseAllPatientsTableFiltersProps
) {
  const handleSearchChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      props.allPatientsTable.handleSearchChange(event.target.value);
    },
    [props.allPatientsTable]
  );

  const handleStatusChange = React.useCallback(
    (value: string) => {
      props.allPatientsTable.setStatusFilter(value as FilterStatus);
    },
    [props.allPatientsTable]
  );

  return {
    handleSearchChange,
    handleStatusChange
  };
}
