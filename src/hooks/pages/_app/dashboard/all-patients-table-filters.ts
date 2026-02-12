import * as React from 'react';

import type {
  AllPatientsTableHook,
  FilterStatus
} from './all-patients-table';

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
      props.allPatientsTable.handleStatusFilterChange(value as FilterStatus);
    },
    [props.allPatientsTable]
  );

  return {
    handleSearchChange,
    handleStatusChange
  };
}
