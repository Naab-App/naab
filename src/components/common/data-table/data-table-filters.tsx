import * as React from 'react';

import type {
  ActiveFilters,
  DataTableFiltersConfig,
  DateRange,
  FilterDropdownConfig,
  FilterDateRangeConfig,
  FilterDateConfig
} from '@/@types/common/data-table-filters';
import { FunnelSimpleIcon, MagnifyingGlassIcon, XIcon, CaretDownIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { CompactDateRangePicker } from '@/components/common/compact-date-range-picker';
import { SimpleDatePicker } from '@/components/common/simple-date-picker';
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
  const [dates, setDates] = React.useState<Record<string, Date | null>>({});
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
  const dateFilters = config.filters?.filter(
    (f): f is FilterDateConfig => f.type === 'date'
  );
  const hasFilters = (dropdownFilters && dropdownFilters.length > 0) || (dateRangeFilters && dateRangeFilters.length > 0) || (dateFilters && dateFilters.length > 0);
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
          dateRanges,
          dates
        });
      }, DEBOUNCE_MS);
    },
    [dataTable, onFiltersChange, dropdownValues, dateRanges, dates]
  );
  const handleDropdownChange = React.useCallback(
    (field: string, value: string) => {
      const newDropdownValues = { ...dropdownValues, [field]: value };
      setDropdownValues(newDropdownValues);
      onFiltersChange?.({
        search: searchValue,
        dropdowns: newDropdownValues,
        dateRanges,
        dates
      });
    },
    [dropdownValues, searchValue, dateRanges, dates, onFiltersChange]
  );
  const handleDateRangeChange = React.useCallback(
    (field: string, range: DateRange) => {
      const newDateRanges = { ...dateRanges, [field]: range };
      setDateRanges(newDateRanges);
      onFiltersChange?.({
        search: searchValue,
        dropdowns: dropdownValues,
        dateRanges: newDateRanges,
        dates
      });
    },
    [dateRanges, searchValue, dropdownValues, dates, onFiltersChange]
  );
  const handleDateChange = React.useCallback(
    (field: string, date: Date | null) => {
      const newDates = { ...dates, [field]: date };
      setDates(newDates);
      onFiltersChange?.({
        search: searchValue,
        dropdowns: dropdownValues,
        dateRanges,
        dates: newDates
      });
    },
    [dates, searchValue, dropdownValues, dateRanges, onFiltersChange]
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
      dateRanges,
      dates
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
                {/* Row 1: Full-width search input */}
                <div className="flex items-center h-9 w-full bg-background-base border border-border-default rounded-lg overflow-hidden focus-within:border-border-dark">
                  <div className="flex items-center justify-center w-9 shrink-0">
                    <MagnifyingGlassIcon
                      className="size-4 text-text-tertiary"
                      weight="regular"
                    />
                  </div>
                  <input
                    type="text"
                    value={searchValue}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder={placeholder}
                    className="flex-1 h-full bg-transparent text-sm text-text-primary placeholder:text-text-tertiary outline-none pe-3"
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
                {/* Row 2: Status dropdown + Date picker side by side */}
                <div className="flex items-center gap-2">
                  {dropdownFilters?.map((filter) => (
                    <Select
                      key={filter.field}
                      value={dropdownValues[filter.field] || 'all'}
                      onValueChange={(value) => handleDropdownChange(filter.field, value)}
                    >
                      <SelectTrigger className="h-9 text-sm flex-1">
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
                    <div key={filter.field} className="flex-1">
                      <CompactDateRangePicker
                        label={filter.label}
                        value={dateRanges[filter.field] || { from: null, to: null }}
                        onChange={(range) => handleDateRangeChange(filter.field, range)}
                      />
                    </div>
                  ))}
                  {dateFilters?.map((filter) => (
                    <div key={filter.field} className="flex-1">
                      <SimpleDatePicker
                        label={filter.label}
                        value={dates[filter.field] || null}
                        onChange={(date) => handleDateChange(filter.field, date)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Desktop view
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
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
        {hasFilters && (
          <Button
            variant="outline"
            size="sm"
            className="h-9 px-3 gap-2"
            onClick={() => setIsFiltersExpanded(!isFiltersExpanded)}
          >
            <FunnelSimpleIcon className="size-4" weight="bold" />
            <span className="text-sm">{t('common.filters.filters')}</span>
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
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-2 flex-wrap pb-1">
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
              {dateFilters?.map((filter) => (
                <SimpleDatePicker
                  key={filter.field}
                  label={filter.label}
                  value={dates[filter.field] || null}
                  onChange={(date) => handleDateChange(filter.field, date)}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
