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
import { useBreakpoint } from '@/hooks/common';
import type { AllCustomersTableHook } from '@/hooks/pages/_app/dashboard/all-customers-table';
import { useAllCustomersTableFilters } from '@/hooks/pages/_app/dashboard/all-customers-table-filters';

interface AllCustomersTableFiltersProps {
  allCustomersTable: AllCustomersTableHook;
}

export function AllCustomersTableFilters(props: AllCustomersTableFiltersProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const filters = useAllCustomersTableFilters({
    allCustomersTable: props.allCustomersTable
  });
  const table = props.allCustomersTable;

  if (isMobile) {
    return (
      <div className="flex items-center gap-2">
        <Input
          value={table.searchTerm}
          onChange={filters.handleSearchChange}
          prefixIcon={
            <MagnifyingGlassIcon
              className="size-4 text-text-secondary"
              weight="regular"
            />
          }
          placeholder={t('dashboard.allCustomers.filters.searchPlaceholder')}
          className="flex-1 h-9 text-sm"
        />
        <Select
          value={table.statusFilter}
          onValueChange={filters.handleStatusChange}
        >
          <SelectTrigger className="h-9 w-9 px-0 justify-center shrink-0 [&>svg:last-child]:hidden">
            <FunnelSimpleIcon className="size-4" weight="bold" />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value="all">
              {t('dashboard.allCustomers.filters.allStatuses')}
            </SelectItem>
            {Object.entries(table.statusMeta).map(([value, meta]) => (
              <SelectItem key={value} value={value}>
                <p>{meta.label}</p>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-1 flex-wrap gap-3">
        <Input
          value={table.searchTerm}
          onChange={filters.handleSearchChange}
          prefixIcon={
            <MagnifyingGlassIcon
              className="size-4 text-text-secondary"
              weight="regular"
            />
          }
          placeholder={t('dashboard.allCustomers.filters.searchPlaceholder')}
          className="flex-1 min-w-64 max-w-xl"
        />
        <Select value={table.statusFilter} onValueChange={filters.handleStatusChange}>
          <SelectTrigger className="min-w-45">
            <SelectValue
              placeholder={t(
                'dashboard.allCustomers.filters.statusPlaceholder'
              )}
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
