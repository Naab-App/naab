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
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { AllPatientsTableHook } from '@/hooks/pages/_app/dashboard/all-patients-table';
import { useAllPatientsTableFilters } from '@/hooks/pages/_app/dashboard/all-patients-table-filters';

interface AllPatientsTableFiltersProps {
  allPatientsTable: AllPatientsTableHook;
}

export function AllPatientsTableFilters(props: AllPatientsTableFiltersProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const filters = useAllPatientsTableFilters({
    allPatientsTable: props.allPatientsTable
  });
  const table = props.allPatientsTable;

  if (isMobile) {
    return (
      <div className="flex items-center gap-2">
        <Input
          size="md"
          value={table.searchTerm}
          onChange={filters.handleSearchChange}
          prefixIcon={
            <MagnifyingGlassIcon
              className="size-4 text-text-secondary"
              weight="regular"
            />
          }
          placeholder={t('dashboard.allCustomers.filters.searchPlaceholder')}
          className="flex-1"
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
          className="flex-1 min-w-0"
        />
        <Select
          value={table.statusFilter}
          onValueChange={filters.handleStatusChange}
        >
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
        size="lgp"
        className="whitespace-nowrap"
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
