import * as React from 'react';

import {
  CaretDownIcon,
  FunnelSimpleIcon,
  MagnifyingGlassIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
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
import type {
  AllCustomersTableHook,
  FilterStatus
} from '@/hooks/pages/_app/dashboard/all-customers-table';
import { cn } from '@/utils/common';

interface AllCustomersTableFiltersProps {
  allCustomersTable: AllCustomersTableHook;
}

export function AllCustomersTableFilters(props: AllCustomersTableFiltersProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const [isFiltersOpen, setIsFiltersOpen] = React.useState(false);
  const table = props.allCustomersTable;

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    table.handleSearchChange(event.target.value);
  };

  const handleStatusChange = (value: string) => {
    table.handleStatusFilterChange(value as FilterStatus);
  };

  const toggleFilters = () => setIsFiltersOpen(!isFiltersOpen);

  if (isMobile) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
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
            className="flex-1 h-9 text-sm"
          />
          <Button
            variant="outline"
            size="sm"
            className="h-9 px-3 shrink-0"
            onClick={toggleFilters}
          >
            <FunnelSimpleIcon className="size-4" weight="bold" />
            <CaretDownIcon
              className={cn(
                'size-3 transition-transform duration-200',
                isFiltersOpen && 'rotate-180'
              )}
            />
          </Button>
        </div>
        <AnimatePresence>
          {isFiltersOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="flex flex-col gap-2 pt-0.5">
                <Select
                  value={table.statusFilter}
                  onValueChange={handleStatusChange}
                >
                  <SelectTrigger className="h-9 text-sm">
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
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 text-sm"
                  prefixIcon={FunnelSimpleIcon}
                  prefixIconProps={{ className: 'size-4', weight: 'bold' }}
                  disabled={!table.filtersAreActive}
                  onClick={table.handleResetFilters}
                >
                  {t('dashboard.allCustomers.filters.reset')}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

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
