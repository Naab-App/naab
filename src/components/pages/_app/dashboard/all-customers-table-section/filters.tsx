import * as React from 'react';

import { FunnelSimpleIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type {
  AllCustomersTableHook,
  FilterStatus
} from '@/hooks/pages/_app/dashboard/all-customers-table';

interface AllCustomersTableFiltersProps {
  allCustomersTable: AllCustomersTableHook;
}

interface AllCustomersTableFiltersComponentProps {
  props: AllCustomersTableFiltersProps;
}

export function AllCustomersTableFilters(
  props: AllCustomersTableFiltersComponentProps
) {
  const { t } = useTranslation();
  const filtersProps = props.props;
  const table = filtersProps.allCustomersTable;

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    table.handleSearchChange(event.target.value);
  };

  const handleStatusChange = (value: string) => {
    table.handleStatusFilterChange(value as FilterStatus);
  };

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-1 flex-wrap gap-3">
        <Input
          value={table.searchTerm}
          onChange={handleSearchChange}
          prefixIcon={
            <MagnifyingGlassIcon
              className="size-4 text-text-secondary"
              weight="regular"
            />
          }
          placeholder={t('dashboard.allCustomers.filters.searchPlaceholder')}
          className="flex-1 min-w-64 max-w-xl"
        />
        <Select value={table.statusFilter} onValueChange={handleStatusChange}>
          <SelectTrigger className="min-w-45">
            <SelectValue
              placeholder={t('dashboard.allCustomers.filters.statusPlaceholder')}
            />
          </SelectTrigger>
          <SelectContent align="end" className="w-full">
            <SelectItem value="all">
              {t('dashboard.allCustomers.filters.allStatuses')}
            </SelectItem>
            {Object.entries(table.statusMeta).map(([value, meta]) => (
              <SelectItem key={value} value={value} className="w-full">
                <p>{meta.label}</p>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button
        variant="outline"
        className="whitespace-nowrap h-10"
        prefixIcon={FunnelSimpleIcon}
        prefixIconProps={{ className: 'size-4', weight: 'bold' }}
        disabled={!table.filtersAreActive}
        onClick={table.handleResetFilters}
      >
        {t('dashboard.allCustomers.filters.reset')}
      </Button>
    </div>
  );
}
