import * as React from 'react';

import type { AllCustomersTableHook, FilterStatus } from './all-customers-table';

interface UseAllCustomersTableFiltersProps {
  allCustomersTable: AllCustomersTableHook;
}

export type UseAllCustomersTableFiltersHook = ReturnType<typeof useAllCustomersTableFilters>;

export function useAllCustomersTableFilters(props: UseAllCustomersTableFiltersProps) {
  const [isFiltersOpen, setIsFiltersOpen] = React.useState(false);

  const handleSearchChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      props.allCustomersTable.handleSearchChange(event.target.value);
    },
    [props.allCustomersTable]
  );

  const handleStatusChange = React.useCallback(
    (value: string) => {
      props.allCustomersTable.handleStatusFilterChange(value as FilterStatus);
    },
    [props.allCustomersTable]
  );

  const toggleFilters = React.useCallback(() => {
    setIsFiltersOpen((prev) => !prev);
  }, []);

  return {
    isFiltersOpen,
    handleSearchChange,
    handleStatusChange,
    toggleFilters
  };
}
