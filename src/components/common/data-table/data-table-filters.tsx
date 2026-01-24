import * as React from 'react';

import type {
  ActiveFilters,
  DataTableFiltersConfig,
  DateRange,
  FilterDropdownConfig,
  FilterDateRangeConfig
} from '@/@types/common/data-table-filters';
import { FunnelSimpleIcon, MagnifyingGlassIcon, XIcon, CaretDownIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { CompactDateRangePicker } from '@/components/common/compact-date-range-picker';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useBreakpoint } from '@/hooks/common';
import type { DataTableHook } from '@/hooks/common/data-table';
import { cn } from '@/utils/common';

interface DataTableFiltersProps<TData> {
  dataTable: DataTableHook<TData>;
  config: DataTableFiltersConfig;
  onFiltersChange?: (filters: ActiveFilters) => void;
}

const DEBOUNCE_MS = 300;

export function DataTableFilters<TData>(props: DataTableFiltersProps<TData>) {
  const { dataTable, config, onFiltersChange } = props;
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const [searchValue, setSearchValue] = React.useState('');
  const [isSearchExpanded, setIsSearchExpanded] = React.useState(false);
  const [isFiltersExpanded, setIsFiltersExpanded] = React.useState(false);
  const [dropdownValues, setDropdownValues] = React.useState<
    Record<string, string>
  >({});
  const [dateRanges, setDateRanges] = React.useState<Record<string, DateRange>>(
    {}
  );
  const inputRef = React.useRef<HTMLInputElement>(null);
  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const placeholder =
    config.searchPlaceholder ?? t('common.dataTable.searchPlaceholder');
  const dropdownFilters = config.filters?.filter(
    (f): f is FilterDropdownConfig => f.type === 'dropdown'
  );
  const dateRangeFilters = config.filters?.filter(
    (f): f is FilterDateRangeConfig => f.type === 'dateRange'
  );
  const hasFilters = (dropdownFilters && dropdownFilters.length > 0) || (dateRangeFilters && dateRangeFilters.length > 0);
  const handleSearchChange = React.useCallback(
    (value: string) => {
      setSearchValue(value);
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        dataTable.setSearchQuery(value);
        onFiltersChange?.({
          search: value,
          dropdowns: dropdownValues,
          dateRanges
        });
      }, DEBOUNCE_MS);
    },
    [dataTable, onFiltersChange, dropdownValues, dateRanges]
  );
  const handleDropdownChange = React.useCallback(
    (field: string, value: string) => {
      const newDropdownValues = { ...dropdownValues, [field]: value };
      setDropdownValues(newDropdownValues);
      onFiltersChange?.({
        search: searchValue,
        dropdowns: newDropdownValues,
        dateRanges
      });
    },
    [dropdownValues, searchValue, dateRanges, onFiltersChange]
  );
  const handleDateRangeChange = React.useCallback(
    (field: string, range: DateRange) => {
      const newDateRanges = { ...dateRanges, [field]: range };
      setDateRanges(newDateRanges);
      onFiltersChange?.({
        search: searchValue,
        dropdowns: dropdownValues,
        dateRanges: newDateRanges
      });
    },
    [dateRanges, searchValue, dropdownValues, onFiltersChange]
  );
  const handleExpandSearch = () => {
    setIsSearchExpanded(true);
  };
  const handleCloseSearch = () => {
    setSearchValue('');
    dataTable.setSearchQuery('');
    onFiltersChange?.({
      search: '',
      dropdowns: dropdownValues,
      dateRanges
    });
    setIsSearchExpanded(false);
  };
  React.useEffect(() => {
    if (isSearchExpanded && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isSearchExpanded]);
  React.useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  // Mobile view
  if (isMobile) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          {!isSearchExpanded ? (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="equal"
                      className="size-9"
                      onClick={handleExpandSearch}
                      aria-label={t('common.tooltips.search')}
                    />
                  }
                >
                  <MagnifyingGlassIcon className="size-4.5" weight="regular" />
                </TooltipTrigger>
                <TooltipContent>{t('common.tooltips.search')}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : (
            <div className="flex items-center h-9 flex-1 bg-background-base border border-border-default rounded-lg overflow-hidden focus-within:border-border-dark">
              <div className="flex items-center justify-center w-9 shrink-0">
                <MagnifyingGlassIcon
                  className="size-4 text-text-tertiary"
                  weight="regular"
                />
              </div>
              <input
                ref={inputRef}
                type="text"
                value={searchValue}
                onChange={(e) => handleSearchChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && handleCloseSearch()}
                placeholder={placeholder}
                className="flex-1 h-full bg-transparent text-sm text-text-primary placeholder:text-text-tertiary outline-none"
              />
              <Button
                variant="ghost"
                size="equal"
                className="size-9 rounded-none"
                onClick={handleCloseSearch}
              >
                <XIcon className="size-4 text-text-tertiary" weight="bold" />
              </Button>
            </div>
          )}
          {hasFilters && (
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3 shrink-0"
              onClick={() => setIsFiltersExpanded(!isFiltersExpanded)}
            >
              <FunnelSimpleIcon className="size-4" weight="bold" />
              <CaretDownIcon
                className={cn(
                  'size-3 transition-transform duration-200',
                  isFiltersExpanded && 'rotate-180'
                )}
              />
            </Button>
          )}
        </div>
        <AnimatePresence>
          {isFiltersExpanded && hasFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="flex flex-col gap-2 pt-0.5">
                {dropdownFilters?.map((filter) => (
                  <Select
                    key={filter.field}
                    value={dropdownValues[filter.field] || 'all'}
                    onValueChange={(value) => handleDropdownChange(filter.field, value)}
                  >
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue placeholder={filter.label} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('common.filters.all')}</SelectItem>
                      {filter.options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ))}
                {dateRangeFilters?.map((filter) => (
                  <CompactDateRangePicker
                    key={filter.field}
                    label={filter.label}
                    value={dateRanges[filter.field] || { from: null, to: null }}
                    onChange={(range) => handleDateRangeChange(filter.field, range)}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Desktop view
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div
        className={cn(
          'flex items-center h-9 w-56 bg-background-base border border-border-default rounded-lg overflow-hidden transition-colors',
          'focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20'
        )}
      >
        <div className="flex items-center justify-center w-9 shrink-0">
          <MagnifyingGlassIcon
            className="size-4 text-text-tertiary"
            weight="regular"
          />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={searchValue}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 h-full bg-transparent text-sm text-text-primary placeholder:text-text-tertiary outline-none pe-2"
        />
        {searchValue && (
          <Button
            variant="ghost"
            size="equal"
            className="size-8 rounded-none hover:bg-transparent"
            onClick={() => handleSearchChange('')}
          >
            <XIcon className="size-3.5 text-text-tertiary" weight="bold" />
          </Button>
        )}
      </div>
      {dropdownFilters?.map((filter) => (
        <Select
          key={filter.field}
          value={dropdownValues[filter.field] || 'all'}
          onValueChange={(value) => handleDropdownChange(filter.field, value)}
        >
          <SelectTrigger className="h-9 w-auto min-w-32 gap-2">
            <SelectValue placeholder={filter.label} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('common.filters.all')}</SelectItem>
            {filter.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
      {dateRangeFilters?.map((filter) => (
        <CompactDateRangePicker
          key={filter.field}
          label={filter.label}
          value={dateRanges[filter.field] || { from: null, to: null }}
          onChange={(range) => handleDateRangeChange(filter.field, range)}
        />
      ))}
    </div>
  );
}
